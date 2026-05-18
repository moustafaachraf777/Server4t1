import type { Socket } from 'node:net'
import type { ActionServerToClient } from '../actions.js'
import {
	buildProtocolV2EnvelopeFromAction,
	isUtilityServerAction,
} from '../protocol/v2/index.js'
import type { ProtocolV2Envelope } from '../protocol/v2/index.js'

const writeSocketMessage = (
	socket: Socket,
	message: Record<string, unknown>,
	logLabel: string,
	logPayload: Record<string, unknown>,
	shouldLog = true,
) => {
	if (!socket || socket.destroyed) {
		return
	}

	if (shouldLog) {
		console.log(
			`${new Date().toISOString()}: Sent ${logLabel} to client: ${JSON.stringify(
				logPayload,
			)}`,
		)
	}

	socket.write(`${JSON.stringify(message)}\n`)
}

export const createSocketActionSender =
	(socket: Socket) => (action: ActionServerToClient) => {
		const outgoingMessage = isUtilityServerAction(action.action)
			? action
			: buildProtocolV2EnvelopeFromAction(action)
		const { action: actionName, ...actionArgs } = action
		if (!outgoingMessage) {
			throw new Error(
				`No protocol_v2 descriptor registered for socket action "${actionName}"`,
			)
		}

		writeSocketMessage(
			socket,
			outgoingMessage as Record<string, unknown>,
			`action ${actionName}`,
			actionArgs,
			actionName !== 'keepAlive' && actionName !== 'keepAliveAck',
		)
	}

export const createSocketProtocolV2Sender =
	(socket: Socket) => (envelope: ProtocolV2Envelope) => {
		writeSocketMessage(
			socket,
			envelope as Record<string, unknown>,
			`protocol_v2 ${envelope.family}.${envelope.action}`,
			envelope.payload,
		)
	}
