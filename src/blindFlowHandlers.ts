import type Client from './Client.js'
import { parseFiniteInsaneInt } from './InsaneInt.js'
import type { ActionHandlerArgs, ActionPlayHand } from './actions.js'
import { broadcastLobbyPlayerState } from './lobbyPlayerState/broadcasts.js'
import { getEnemies } from './lobbyUtils.js'
import { reconcileActiveMatchState } from './matchResolution.js'
import { sendSystemError } from './protocol/v2/index.js'
import { handleTeamCoopBlindPlayHand } from './teamBlindFlowHandlers.js'

const normalizeHandsLeft = (handsLeft: number) =>
	Math.max(0, Math.floor(handsLeft))

const hasValidOptionalBlindTarget = (
	blindTarget: ActionHandlerArgs<ActionPlayHand>['blindTarget'],
) =>
	blindTarget === undefined ||
	(typeof blindTarget === 'string' &&
		parseFiniteInsaneInt(blindTarget) !== null)

export const playHandAction = (
	{ handsLeft, score, blindTarget }: ActionHandlerArgs<ActionPlayHand>,
	client: Client,
) => {
	const [lobby] = getEnemies(client)

	if (lobby === null) {
		sendSystemError(client, 'You are not in an active match.')
		return
	}

	if (!lobby.isInGame || !client.isInMatch) {
		return
	}

	const parsedScore = parseFiniteInsaneInt(String(score))
	if (!parsedScore) {
		sendSystemError(client, 'Invalid score.')
		return
	}

	if (!hasValidOptionalBlindTarget(blindTarget)) {
		sendSystemError(client, 'Invalid blind target.')
		return
	}

	client.score = parsedScore
	client.handsLeft = normalizeHandsLeft(Number(handsLeft))

	broadcastLobbyPlayerState(lobby, client)

	if (handleTeamCoopBlindPlayHand(blindTarget, client)) {
		return
	}

	reconcileActiveMatchState(lobby)
}
