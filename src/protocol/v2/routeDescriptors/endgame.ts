import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoutes,
	clientIntent,
	serverState,
} from './shared.js'

const ENDGAME_CLIENT_ACTIONS = [
	'getEndGameJokers',
	'receiveEndGameJokers',
	'getNemesisDeck',
	'receiveNemesisDeck',
	'endGameStatsRequested',
	'nemesisEndGameStats',
] as const

const ENDGAME_SERVER_ACTIONS = [
	['winGame', 'win'],
	['loseGame', 'lose'],
	'getEndGameJokers',
	'receiveEndGameJokers',
	'getNemesisDeck',
	'receiveNemesisDeck',
	'endGameStatsRequested',
	'nemesisEndGameStats',
] as const

export const ENDGAME_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	...actionRoutes(
		'endgame',
		PROTOCOL_V2_SCHEMA_IDS.endgameState,
		clientIntent,
		ENDGAME_CLIENT_ACTIONS,
	),
	...actionRoutes(
		'endgame',
		PROTOCOL_V2_SCHEMA_IDS.endgameState,
		serverState,
		ENDGAME_SERVER_ACTIONS,
	),
]
