import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoute,
	clientIntent,
	serverSnapshot,
} from './shared.js'

export const LOBBY_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	actionRoute(
		'createLobby',
		clientIntent('lobby', 'create', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'joinLobby',
		clientIntent('lobby', 'join', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'leaveLobby',
		clientIntent('lobby', 'leave', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'kickPlayer',
		clientIntent('lobby', 'kick', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'makePlayerHost',
		clientIntent('lobby', 'makeHost', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'setLobbyType',
		clientIntent('lobby', 'setType', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'setTeam',
		clientIntent('lobby', 'setTeam', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'setTeamLock',
		clientIntent('lobby', 'setTeamLock', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'readyLobby',
		clientIntent('lobby', 'ready', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'unreadyLobby',
		clientIntent('lobby', 'unready', PROTOCOL_V2_SCHEMA_IDS.lobbyIntent),
	),
	actionRoute(
		'lobbyInfo',
		clientIntent(
			'lobby',
			'requestSnapshot',
			PROTOCOL_V2_SCHEMA_IDS.lobbyIntent,
		),
	),
	actionRoute(
		'joinedLobby',
		serverSnapshot('lobby', 'joined', PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot),
	),
	actionRoute(
		'rejoinedLobby',
		serverSnapshot('lobby', 'rejoined', PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot),
	),
	actionRoute(
		'lobbyInfo',
		serverSnapshot('lobby', 'snapshot', PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot),
	),
	actionRoute(
		'lobbyOptions',
		serverSnapshot('lobby', 'options', PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot),
	),
	actionRoute(
		'lobbyPlayerTeam',
		serverSnapshot('lobby', 'playerTeam', PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot),
	),
	actionRoute(
		'lobbyNemesisAssignments',
		serverSnapshot(
			'lobby',
			'nemesisAssignments',
			PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot,
		),
	),
	actionRoute(
		'kickedFromLobby',
		serverSnapshot('lobby', 'kicked', PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot),
	),
	actionRoute(
		'enemyDisconnected',
		serverSnapshot(
			'lobby',
			'enemyDisconnected',
			PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot,
		),
	),
	actionRoute(
		'enemyReconnected',
		serverSnapshot(
			'lobby',
			'enemyReconnected',
			PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot,
		),
	),
	actionRoute(
		'handyMPExtensionLobbyEnabled',
		serverSnapshot(
			'lobby',
			'handyMPExtensionLobbyEnabled',
			PROTOCOL_V2_SCHEMA_IDS.lobbySnapshot,
		),
	),
]
