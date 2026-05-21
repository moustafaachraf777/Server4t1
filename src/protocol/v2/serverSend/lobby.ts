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
	protocolServerFamilyOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const LOBBY_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	protocolServerFamilyOwnership('lobby', [
		'joinedLobby',
		'rejoinedLobby',
		'lobbyInfo',
		'lobbyOptions',
		'lobbyPlayerTeam',
		'lobbyNemesisAssignments',
		'kickedFromLobby',
		'enemyDisconnected',
		'enemyReconnected',
		'handyMPExtensionLobbyEnabled',
	])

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
