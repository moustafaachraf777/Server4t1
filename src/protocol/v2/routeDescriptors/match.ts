import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoute,
	clientIntent,
	serverState,
} from './shared.js'

export const MATCH_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	actionRoute(
		'returnToLobby',
		clientIntent('match', 'returnToLobby', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'startGame',
		clientIntent('match', 'startGame', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'readyBlind',
		clientIntent('match', 'readyBlind', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'unreadyBlind',
		clientIntent('match', 'unreadyBlind', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'readySkipBlind',
		clientIntent('match', 'readySkipBlind', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'unreadySkipBlind',
		clientIntent(
			'match',
			'unreadySkipBlind',
			PROTOCOL_V2_SCHEMA_IDS.matchIntent,
		),
	),
	actionRoute(
		'playHand',
		clientIntent('match', 'playHand', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'stopGame',
		clientIntent('match', 'stopGame', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'lobbyOptions',
		clientIntent('match', 'lobbyOptions', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'failRound',
		clientIntent('match', 'failRound', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'setAnte',
		clientIntent('match', 'setAnte', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'setLocation',
		clientIntent('match', 'setLocation', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'newRound',
		clientIntent('match', 'newRound', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'setFurthestBlind',
		clientIntent(
			'match',
			'setFurthestBlind',
			PROTOCOL_V2_SCHEMA_IDS.matchIntent,
		),
	),
	actionRoute(
		'skip',
		clientIntent('match', 'skip', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'failTimer',
		clientIntent('match', 'failTimer', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'startAnteTimer',
		clientIntent('match', 'startAnteTimer', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'pauseAnteTimer',
		clientIntent('match', 'pauseAnteTimer', PROTOCOL_V2_SCHEMA_IDS.matchIntent),
	),
	actionRoute(
		'startGame',
		serverState('match', 'startGame', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'startBlind',
		serverState('match', 'startBlind', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'stopGame',
		serverState('match', 'stopGame', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'endPvP',
		serverState('match', 'endPvp', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'enemyInfo',
		serverState('match', 'enemyInfo', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'playerInfo',
		serverState('match', 'playerInfo', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'enemyLocation',
		serverState('match', 'enemyLocation', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'startAnteTimer',
		serverState('match', 'startAnteTimer', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'pauseAnteTimer',
		serverState('match', 'pauseAnteTimer', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
	actionRoute(
		'speedrun',
		serverState('match', 'speedrun', PROTOCOL_V2_SCHEMA_IDS.matchState),
	),
]
