import type { ActionHandlers } from './actions.js'
import { moddedAction } from './headToHeadHandlers.js'
import {
	asteroidAction,
	eatPizzaAction,
	letsGoGamblingNemesisAction,
	removePhantomAction,
	sendPhantomAction,
	soldJokerAction,
	spentLastShopAction,
} from './relayHandlers.js'
import {
	magnetAction,
	magnetResponseAction,
} from './targetedRelayHandlers/feature.js'
import {
	teamCardSyncAction,
	teamHandLevelSyncAction,
} from './teamCardSyncHandlers.js'

export const featureRelayActionHandlers = {
	sendPhantom: sendPhantomAction,
	removePhantom: removePhantomAction,
	asteroid: asteroidAction,
	letsGoGamblingNemesis: letsGoGamblingNemesisAction,
	eatPizza: eatPizzaAction,
	soldJoker: soldJokerAction,
	spentLastShop: spentLastShopAction,
	magnet: magnetAction,
	magnetResponse: magnetResponseAction,
	moddedAction: moddedAction,
	teamCardSync: teamCardSyncAction,
	teamHandLevelSync: teamHandLevelSyncAction,
} satisfies Partial<ActionHandlers>
