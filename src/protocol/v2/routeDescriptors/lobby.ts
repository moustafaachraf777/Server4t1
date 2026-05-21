import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoutes,
	clientIntent,
	serverSnapshot,
} from './shared.js'

export const LOBBY_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	...actionRoutes('lobby', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent, clientIntent, [
		['createLobby', 'create'],
		['joinLobby', 'join'],
		['leaveLobby', 'leave'],
		['kickPlayer', 'kick'],
		['makePlayerHost', 'makeHost'],
		['setLobbyType', 'setType'],
		'setTeam',
		'setTeamLock',
		['readyLobby', 'ready'],
		['unreadyLobby', 'unready'],
		['lobbyInfo', 'requestSnapshot'],
	]),
	...actionRoutes(
		'lobby',
		PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot,
		serverSnapshot,
		[
			['joinedLobby', 'joined'],
			['rejoinedLobby', 'rejoined'],
			['lobbyInfo', 'snapshot'],
			['lobbyOptions', 'options'],
			['lobbyPlayerTeam', 'playerTeam'],
			['lobbyNemesisAssignments', 'nemesisAssignments'],
			['kickedFromLobby', 'kicked'],
			'enemyDisconnected',
			'enemyReconnected',
			'handyMPExtensionLobbyEnabled',
		],
	),
]
