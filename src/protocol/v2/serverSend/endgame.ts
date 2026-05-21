import type {
	ActionGetEndGameJokersRequest,
	ActionGetNemesisDeckRequest,
	ActionGetNemesisStatsRequest,
	ActionLoseGame,
	ActionReceiveEndGameJokersRequest,
	ActionReceiveNemesisDeckRequest,
	ActionReceiveNemesisStatsRequest,
	ActionWinGame,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerFamilyOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const ENDGAME_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	protocolServerFamilyOwnership('endgame', [
		'winGame',
		'loseGame',
		'getEndGameJokers',
		'receiveEndGameJokers',
		'getNemesisDeck',
		'receiveNemesisDeck',
		'endGameStatsRequested',
		'nemesisEndGameStats',
	])

export type EndgameProtocolServerAction =
	| ActionWinGame
	| ActionLoseGame
	| ActionGetEndGameJokersRequest
	| ActionReceiveEndGameJokersRequest
	| ActionGetNemesisDeckRequest
	| ActionReceiveNemesisDeckRequest
	| ActionGetNemesisStatsRequest
	| ActionReceiveNemesisStatsRequest

export const sendEndgameServerAction: (
	client: ProtocolV2CapableClient,
	action: EndgameProtocolServerAction,
) => void = sendProtocolServerAction
