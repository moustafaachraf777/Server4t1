import type {
	ActionConnected,
	ActionError,
	ActionRequestVersion,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerActionOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const SYSTEM_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	[
		protocolServerActionOwnership('connected', 'system'),
		protocolServerActionOwnership('error', 'system'),
		protocolServerActionOwnership('version', 'system'),
	]

export const sendSystemConnected = (client: ProtocolV2CapableClient) => {
	sendProtocolServerAction(client, { action: 'connected' })
}

export const sendSystemError = (
	client: ProtocolV2CapableClient,
	message: string,
) => {
	sendProtocolServerAction(client, {
		action: 'error',
		message,
	})
}

export const sendSystemRequestVersion = (client: ProtocolV2CapableClient) => {
	sendProtocolServerAction(client, { action: 'version' })
}

export type SystemProtocolServerAction =
	| ActionConnected
	| ActionError
	| ActionRequestVersion
