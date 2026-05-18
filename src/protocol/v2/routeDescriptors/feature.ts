import { PROTOCOL_V2_SCHEMA_IDS } from '../schemaIds.js'
import {
	type ActionRouteEntry,
	actionRoutes,
	clientIntent,
	serverState,
} from './shared.js'

const FEATURE_CLIENT_ACTIONS = [
	'handyMPExtensionEnable',
	'handyMPExtensionDisable',
	'sendPhantom',
	'removePhantom',
	'asteroid',
	'letsGoGamblingNemesis',
	'eatPizza',
	'soldJoker',
	'spentLastShop',
	'magnet',
	'magnetResponse',
	'moddedAction',
] as const

const FEATURE_SERVER_ACTIONS = [
	'sendPhantom',
	'removePhantom',
	'asteroid',
	'letsGoGamblingNemesis',
	'eatPizza',
	'soldJoker',
	'spentLastShop',
	'magnet',
	'magnetResponse',
	'moddedAction',
	'jimboAppear',
	'jimboTalk',
	'jimboMove',
	'jimboRemove',
] as const

export const FEATURE_ROUTE_ENTRIES: readonly ActionRouteEntry[] = [
	...actionRoutes(
		'feature',
		PROTOCOL_V2_SCHEMA_IDS.featureEvent,
		clientIntent,
		FEATURE_CLIENT_ACTIONS,
	),
	...actionRoutes(
		'feature',
		PROTOCOL_V2_SCHEMA_IDS.featureEvent,
		serverState,
		FEATURE_SERVER_ACTIONS,
	),
]
