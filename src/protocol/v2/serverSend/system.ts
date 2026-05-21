import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerFamilyOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const SYSTEM_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	protocolServerFamilyOwnership('system', ['connected', 'error', 'version'])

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
