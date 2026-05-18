import type Client from './Client.js'
import type {
	ActionHandlerArgs,
	ActionSetAnte,
	ActionSetFurthestBlind,
	ActionSetLocation,
	ActionSkip,
} from './actions.js'
import { setClientLocation } from './clientState.js'
import {
	addLobbyAnteTimerSkipCount,
	buildLobbyAnteTimerAction,
	normalizeLobbyAnteValue,
	resetLobbyAnteTimer,
} from './lobbyAnteTimer.js'
import { broadcastLobbyMatchAction } from './lobbyBroadcasts.js'
import { broadcastLobbyPlayerState } from './lobbyPlayerState/broadcasts.js'
import { resetLobbyTeamLifeBlocker } from './lobbyPlayerState/lives.js'
import { getLobbyActivePlayers } from './lobbyPlayerState/queries.js'
import { finalizeMatchResults } from './matchGameOver.js'

const normalizeNonNegativeInteger = (number: number) => {
	const value = Number(number)
	if (!Number.isFinite(value)) {
		return null
	}

	return Math.max(0, Math.floor(value))
}

const normalizeInteger = (number: number) => {
	const value = Number(number)
	if (!Number.isFinite(value)) {
		return null
	}

	return Math.trunc(value)
}

const isFurthestBlindProgressAhead = (candidate: number, current: number) =>
	candidate > current || (current === 0 && candidate < 0)

export const setAnteAction = (
	{ ante }: ActionHandlerArgs<ActionSetAnte>,
	client: Client,
) => {
	const lobby = client.lobby
	if (lobby?.isInGame && !client.isInMatch) {
		return
	}

	const normalizedAnte = normalizeLobbyAnteValue(ante)
	if (normalizedAnte === null) return

	const previousAnte = client.ante
	client.ante = normalizedAnte

	if (
		lobby &&
		lobby.anteTimer.controllerId === client.id &&
		previousAnte !== normalizedAnte
	) {
		resetLobbyAnteTimer(lobby)
		if (lobby.options?.timer) {
			broadcastLobbyMatchAction(lobby, buildLobbyAnteTimerAction(lobby))
		}
	}
}

export const setLocationAction = (
	{ location }: ActionHandlerArgs<ActionSetLocation>,
	client: Client,
) => {
	if (client.lobby?.isInGame && !client.isInMatch) {
		return
	}

	setClientLocation(client, location)
}

export const newRoundAction = (client: Client) => {
	if (client.lobby?.isInGame && !client.isInMatch) {
		return
	}
	client.livesBlocker = false
	if (client.lobby?.lobbyType === 'teams') {
		resetLobbyTeamLifeBlocker(client.lobby, client.team ?? 1)
	}
}

export const setFurthestBlindAction = (
	{ furthestBlind }: ActionHandlerArgs<ActionSetFurthestBlind>,
	client: Client,
) => {
	const lobby = client.lobby
	const normalizedFurthestBlind = normalizeInteger(furthestBlind)
	if (normalizedFurthestBlind === null) return

	if (isFurthestBlindProgressAhead(normalizedFurthestBlind, client.furthestBlind)) {
		client.furthestBlind = normalizedFurthestBlind
	}
	if (!lobby) return
	if (!client.isInMatch) return

	if (lobby.gameMode === 'survival') {
		const others = getLobbyActivePlayers(lobby).filter(
			(player) => player.id !== client.id,
		)
		const allOthersDead = others.every((player) => player.lives === 0)
		const betterThanAllOthers = others.every(
			(player) =>
				isFurthestBlindProgressAhead(client.furthestBlind, player.furthestBlind),
		)

		if (allOthersDead && betterThanAllOthers) {
			finalizeMatchResults(lobby, [client, ...others], {
				winners: [client],
				losers: others,
			})
		}
	}
}

export const skipAction = (
	{ skips }: ActionHandlerArgs<ActionSkip>,
	client: Client,
) => {
	const lobby = client.lobby
	if (!lobby) return
	if (lobby.isInGame && !client.isInMatch) return

	const normalizedSkips = normalizeNonNegativeInteger(skips)
	if (normalizedSkips === null) return

	const skipDelta = normalizedSkips - client.skips
	client.skips = normalizedSkips
	if (skipDelta > 0 && lobby.options?.timer) {
		addLobbyAnteTimerSkipCount(lobby, client.id, skipDelta)
	}
	broadcastLobbyPlayerState(lobby, client)
}
