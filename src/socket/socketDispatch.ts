import type Client from '../Client.js'
import {
	dispatchIncomingProtocolV2Envelope,
	isProtocolV2EnvelopeCandidate,
	sendSystemError,
	validateProtocolV2EnvelopeForDirection,
} from '../protocol/v2/index.js'
import type { IncomingActionName } from './socketRouteTypes.js'
import { dispatchIncomingAction } from './socketRoutes.js'

type ParsedIncomingSocketMessage = Record<string, unknown> & { action: string }

type HandleIncomingProtocolMessageResult =
	| { kind: 'handled' }
	| {
			kind: 'invalid'
			errorMessage: string
	  }

const handleIncomingProtocolMessage = (
	message: unknown,
	client: Client,
): HandleIncomingProtocolMessageResult => {
	if (!isProtocolV2EnvelopeCandidate(message)) {
		return {
			kind: 'invalid',
			errorMessage:
				'Only protocol_v2 envelopes and keepAlive utility actions are supported',
		}
	}

	const validated = validateProtocolV2EnvelopeForDirection(
		message,
		'client_to_server',
	)
	if (!validated.ok) {
		return {
			kind: 'invalid',
			errorMessage: `Invalid protocol_v2 message: ${validated.reason}`,
		}
	}

	if (
		dispatchIncomingProtocolV2Envelope(
			validated.envelope,
			validated.descriptor,
			client,
		)
	) {
		return {
			kind: 'handled',
		}
	}

	return {
		kind: 'invalid',
		errorMessage: `Unhandled protocol_v2 route: ${validated.descriptor.family}.${validated.descriptor.action} (${validated.descriptor.schemaId})`,
	}
}

const isSocketMessageObject = (
	message: unknown,
): message is Record<string, unknown> =>
	!!message && typeof message === 'object' && !Array.isArray(message)

export const handleIncomingSocketMessage = (
	rawMessage: string,
	client: Client,
) => {
	let parsed: unknown
	try {
		parsed = JSON.parse(rawMessage) as unknown
	} catch (error) {
		const failedToParseError = 'Failed to parse message'
		console.error(failedToParseError, error)
		sendSystemError(client, failedToParseError)
		return
	}

	try {
		const protocolMessage = handleIncomingProtocolMessage(parsed, client)

		if (!isSocketMessageObject(parsed)) {
			sendSystemError(
				client,
				protocolMessage.kind === 'invalid'
					? protocolMessage.errorMessage
					: 'Only protocol_v2 envelopes and keepAlive utility actions are supported',
			)
			return
		}

		const message = parsed as ParsedIncomingSocketMessage
		const { action } = message

		if (typeof action !== 'string' || action.length === 0) {
			sendSystemError(client, 'Failed to parse message')
			return
		}

		if (protocolMessage.kind === 'handled') {
			return
		}

		const isUtilityAction = action === 'keepAlive' || action === 'keepAliveAck'
		if (!isUtilityAction) {
			sendSystemError(client, protocolMessage.errorMessage)
			return
		}

		if (!dispatchIncomingAction(action as IncomingActionName, client)) {
			sendSystemError(client, `Unknown action: ${action}`)
		}
	} catch (error) {
		const failedToHandleError = 'Failed to handle message'
		console.error(failedToHandleError, error)
		sendSystemError(client, failedToHandleError)
	}
}
