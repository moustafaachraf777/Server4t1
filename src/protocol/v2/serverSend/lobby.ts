import type {
	ActionEnemyDisconnected,
	ActionEnemyReconnected,
	ActionHandyMPExtensionLobbyEnabled,
	ActionJoinedLobby,
	ActionKickedFromLobby,
	ActionLobbyInfo,
	ActionLobbyNemesisAssignments,
	ActionLobbyOptions,
	ActionLobbyPlayerTeam,
	ActionRejoinedLobby,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerActionOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const LOBBY_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	[
		protocolServerActionOwnership('joinedLobby', 'lobby'),
		protocolServerActionOwnership('rejoinedLobby', 'lobby'),
		protocolServerActionOwnership('lobbyInfo', 'lobby'),
		protocolServerActionOwnership('lobbyOptions', 'lobby'),
		protocolServerActionOwnership('lobbyPlayerTeam', 'lobby'),
		protocolServerActionOwnership('lobbyNemesisAssignments', 'lobby'),
		protocolServerActionOwnership('kickedFromLobby', 'lobby'),
		protocolServerActionOwnership('enemyDisconnected', 'lobby'),
		protocolServerActionOwnership('enemyReconnected', 'lobby'),
		protocolServerActionOwnership('handyMPExtensionLobbyEnabled', 'lobby'),
	]

export type LobbyProtocolServerAction =
	| ActionJoinedLobby
	| ActionRejoinedLobby
	| ActionLobbyInfo
	| ActionLobbyOptions
	| ActionLobbyPlayerTeam
	| ActionLobbyNemesisAssignments
	| ActionKickedFromLobby
	| ActionEnemyDisconnected
	| ActionEnemyReconnected
	| ActionHandyMPExtensionLobbyEnabled

export const sendLobbyServerAction: (
	client: ProtocolV2CapableClient,
	action: LobbyProtocolServerAction,
) => void = sendProtocolServerAction
