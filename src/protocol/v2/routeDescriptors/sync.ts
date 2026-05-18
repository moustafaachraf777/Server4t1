import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoutes,
	clientIntent,
	serverState,
} from './shared.js'

const SYNC_ACTIONS = [
	['teamCardSync', 'teamCard'],
	['teamHandLevelSync', 'teamHandLevel'],
] as const

export const SYNC_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	...actionRoutes(
		'sync',
		PROTOCOL_V2_SCHEMA_IDS.syncState,
		clientIntent,
		SYNC_ACTIONS,
	),
	...actionRoutes(
		'sync',
		PROTOCOL_V2_SCHEMA_IDS.syncState,
		serverState,
		SYNC_ACTIONS,
	),
]
