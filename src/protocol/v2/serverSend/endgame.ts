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
	protocolServerActionOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const ENDGAME_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	[
		protocolServerActionOwnership('winGame', 'endgame'),
		protocolServerActionOwnership('loseGame', 'endgame'),
		protocolServerActionOwnership('getEndGameJokers', 'endgame'),
		protocolServerActionOwnership('receiveEndGameJokers', 'endgame'),
		protocolServerActionOwnership('getNemesisDeck', 'endgame'),
		protocolServerActionOwnership('receiveNemesisDeck', 'endgame'),
		protocolServerActionOwnership('endGameStatsRequested', 'endgame'),
		protocolServerActionOwnership('nemesisEndGameStats', 'endgame'),
	]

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
