import type {
	ActionTeamCardSync,
	ActionTeamHandLevelSync,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerFamilyOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const SYNC_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	protocolServerFamilyOwnership('sync', [
		'teamCardSync',
		'teamHandLevelSync',
	])

export type SyncProtocolServerAction =
	| ActionTeamCardSync
	| ActionTeamHandLevelSync

export const sendSyncServerAction: (
	client: ProtocolV2CapableClient,
	action: SyncProtocolServerAction,
) => void = sendProtocolServerAction
