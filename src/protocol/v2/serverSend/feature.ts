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
	protocolServerActionOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const FEATURE_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	[
		protocolServerActionOwnership('sendPhantom', 'feature'),
		protocolServerActionOwnership('removePhantom', 'feature'),
		protocolServerActionOwnership('asteroid', 'feature'),
		protocolServerActionOwnership('letsGoGamblingNemesis', 'feature'),
		protocolServerActionOwnership('eatPizza', 'feature'),
		protocolServerActionOwnership('soldJoker', 'feature'),
		protocolServerActionOwnership('spentLastShop', 'feature'),
		protocolServerActionOwnership('magnet', 'feature'),
		protocolServerActionOwnership('magnetResponse', 'feature'),
		protocolServerActionOwnership('moddedAction', 'feature'),
		protocolServerActionOwnership('jimboAppear', 'feature'),
		protocolServerActionOwnership('jimboTalk', 'feature'),
		protocolServerActionOwnership('jimboMove', 'feature'),
		protocolServerActionOwnership('jimboRemove', 'feature'),
	]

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
