import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoutes,
	clientIntent,
	serverState,
} from './shared.js'

const TEAM_CLIENT_ACTIONS = ['syncMoney', 'sendTeamMoney'] as const

const TEAM_SERVER_ACTIONS = [
	['moneyUpdate', 'moneyUpdate'],
	['teamSkipBlind', 'skipBlind'],
] as const

export const TEAM_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	...actionRoutes(
		'team',
		PROTOCOL_V2_SCHEMA_IDS.teamState,
		clientIntent,
		TEAM_CLIENT_ACTIONS,
	),
	...actionRoutes(
		'team',
		PROTOCOL_V2_SCHEMA_IDS.teamState,
		serverState,
		TEAM_SERVER_ACTIONS,
	),
]
