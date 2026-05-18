import type {
	ActionTeamCardSync,
	ActionTeamHandLevelSync,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerActionOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const SYNC_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	[
		protocolServerActionOwnership('teamCardSync', 'sync'),
		protocolServerActionOwnership('teamHandLevelSync', 'sync'),
	]

export type SyncProtocolServerAction =
	| ActionTeamCardSync
	| ActionTeamHandLevelSync

export const sendSyncServerAction: (
	client: ProtocolV2CapableClient,
	action: SyncProtocolServerAction,
) => void = sendProtocolServerAction
