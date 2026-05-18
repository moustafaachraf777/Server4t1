import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoute,
	clientIntent,
	serverSnapshot,
} from './shared.js'

export const SYSTEM_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	actionRoute(
		'username',
		clientIntent('system', 'identity', PROTOCOL_V2_SCHEMA_IDS.systemHello),
	),
	actionRoute(
		'rejoinLobby',
		clientIntent('system', 'rejoin', PROTOCOL_V2_SCHEMA_IDS.systemHello),
	),
	actionRoute(
		'version',
		clientIntent('system', 'hello', PROTOCOL_V2_SCHEMA_IDS.systemHello),
	),
	actionRoute(
		'syncClient',
		clientIntent('system', 'sync', PROTOCOL_V2_SCHEMA_IDS.systemHello),
	),
	actionRoute(
		'connected',
		serverSnapshot(
			'system',
			'connected',
			PROTOCOL_V2_SCHEMA_IDS.systemHelloAck,
		),
	),
	actionRoute(
		'error',
		serverSnapshot('system', 'error', PROTOCOL_V2_SCHEMA_IDS.systemHelloAck),
	),
	actionRoute(
		'version',
		serverSnapshot(
			'system',
			'requestVersion',
			PROTOCOL_V2_SCHEMA_IDS.systemHelloAck,
		),
	),
]
