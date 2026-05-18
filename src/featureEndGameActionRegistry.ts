import type { ActionHandlers } from './actions.js'
import {
	getNemesisDeckAction,
	receiveNemesisDeckAction,
} from './endGame/deck.js'
import {
	getEndGameJokersAction,
	receiveEndGameJokersAction,
} from './endGame/jokers.js'
import {
	receiveNemesisStatsActionHandler,
	requestNemesisStatsActionHandler,
} from './endGame/stats.js'

export const featureEndGameActionHandlers = {
	getEndGameJokers: getEndGameJokersAction,
	receiveEndGameJokers: receiveEndGameJokersAction,
	getNemesisDeck: getNemesisDeckAction,
	receiveNemesisDeck: receiveNemesisDeckAction,
	endGameStatsRequested: requestNemesisStatsActionHandler,
	nemesisEndGameStats: receiveNemesisStatsActionHandler,
} satisfies Partial<ActionHandlers>
