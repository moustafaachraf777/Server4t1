import type { ActionHandlers } from './actions.js'
import { playHandAction } from './blindFlowHandlers.js'
import { readyBlindAction, unreadyBlindAction } from './blindReadyHandlers.js'
import {
	lobbyOptionsAction,
	startGameAction,
	stopGameAction,
} from './gameFlowHandlers.js'
import {
	newRoundAction,
	setAnteAction,
	setFurthestBlindAction,
	setLocationAction,
	skipAction,
} from './matchStateHandlers.js'
import { failRoundAction, failTimerAction } from './roundFailureHandlers.js'
import {
	pauseAnteTimerAction,
	startAnteTimerAction,
} from './targetedRelayHandlers/match.js'
import {
	readySkipBlindAction,
	unreadySkipBlindAction,
} from './teamBlindSkipHandlers.js'
import { sendTeamMoneyAction, syncMoneyAction } from './teamMoneyHandlers.js'

export const matchActionHandlers = {
	startGame: startGameAction,
	readyBlind: readyBlindAction,
	unreadyBlind: unreadyBlindAction,
	readySkipBlind: readySkipBlindAction,
	unreadySkipBlind: unreadySkipBlindAction,
	playHand: playHandAction,
	stopGame: stopGameAction,
	lobbyOptions: lobbyOptionsAction,
	failRound: failRoundAction,
	setAnte: setAnteAction,
	setLocation: setLocationAction,
	newRound: newRoundAction,
	setFurthestBlind: setFurthestBlindAction,
	skip: skipAction,
	failTimer: failTimerAction,
	startAnteTimer: startAnteTimerAction,
	pauseAnteTimer: pauseAnteTimerAction,
	syncMoney: syncMoneyAction,
	sendTeamMoney: sendTeamMoneyAction,
} satisfies Partial<ActionHandlers>
