import type {
	ActionAsteroid,
	ActionEatPizza,
	ActionJimboAppear,
	ActionJimboMove,
	ActionJimboRemove,
	ActionJimboTalk,
	ActionLetsGoGamblingNemesis,
	ActionMagnet,
	ActionMagnetResponse,
	ActionModded,
	ActionRemovePhantom,
	ActionSendPhantom,
	ActionSoldJoker,
	ActionSpentLastShop,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerFamilyOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const FEATURE_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	protocolServerFamilyOwnership('feature', [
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
	])

export type FeatureProtocolServerAction =
	| ActionSendPhantom
	| ActionRemovePhantom
	| ActionAsteroid
	| ActionLetsGoGamblingNemesis
	| ActionEatPizza
	| ActionSoldJoker
	| ActionSpentLastShop
	| ActionMagnet
	| ActionMagnetResponse
	| ActionModded
	| ActionJimboAppear
	| ActionJimboTalk
	| ActionJimboMove
	| ActionJimboRemove

export const sendFeatureServerAction: (
	client: ProtocolV2CapableClient,
	action: FeatureProtocolServerAction,
) => void = sendProtocolServerAction
