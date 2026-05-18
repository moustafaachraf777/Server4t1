import type Client from './Client.js'
import type { LobbyClient } from './LobbyClient.js'
import type { ActionHandlerArgs, ActionReadyBlind } from './actions.js'
import {
	blindReadySatisfied,
	clearPendingBlindReadyState,
	hasDisconnectedPvpBlindBlocker,
	hasDisconnectedTeamBlindBlocker,
	isBlindKindValidForRow,
	normalizeBlindKind,
	normalizeBlindRow,
} from './blindRules.js'
import { SPEEDRUN_REWARD_WINDOW_MS } from './constants.js'
import { resetLobbyAnteTimer } from './lobbyAnteTimer.js'
import { pauseLobbyAnteTimerForControllerRelease } from './lobbyAnteTimerController.js'
import { broadcastLobbyMatchPlayerStates } from './lobbyPlayerState/broadcasts.js'
import { getLobbyActivePlayers } from './lobbyPlayerState/queries.js'
import { getEnemies } from './lobbyUtils.js'
import {
	normalizeStartedBlindHandsLeft,
	preparePlayerForStartedBlind,
} from './playerState.js'
import { sendMatchServerAction, sendSystemError } from './protocol/v2/index.js'
import { startTeamCoopBlindIfReady } from './teamBlindFlowHandlers.js'

const resetPlayersForStartedBlind = (players: LobbyClient[]) => {
	for (const player of players) {
		preparePlayerForStartedBlind(player)
	}
}

const pauseAnteTimerForUnreadyController = (client: Client) => {
	const lobby = client.lobby
	if (
		!lobby ||
		lobby.anteTimer.controllerId !== client.id
	) {
		return
	}

	pauseLobbyAnteTimerForControllerRelease(lobby, client.id)
}

const broadcastGlobalBlindStart = (lobby: Client['lobby']) => {
	if (!lobby) {
		return false
	}

	const activePlayers = getLobbyActivePlayers(lobby)
	if (activePlayers.length === 0) {
		return false
	}

	resetLobbyAnteTimer(lobby)

	const firstReadyAt = lobby.sessionState.getFirstReadyAt()
	if (firstReadyAt && Date.now() - firstReadyAt <= SPEEDRUN_REWARD_WINDOW_MS) {
		for (const player of activePlayers) {
			if (!player.firstReady) {
				sendMatchServerAction(player, { action: 'speedrun' })
			}
		}
	}
	lobby.sessionState.clearFirstReadyAt()

	resetPlayersForStartedBlind(activePlayers)
	lobby.teamState.clearBlindTargets()
	lobby.teamState.clearLifeBlockers()
	lobby.teamState.clearResolvedCoopTeams()

	for (const player of activePlayers) {
		sendMatchServerAction(player, { action: 'startBlind' })
	}
	broadcastLobbyMatchPlayerStates(lobby, activePlayers)

	return true
}

export const tryStartPendingPvpBlindIfReady = (
	lobby: Client['lobby'],
): boolean => {
	if (!lobby || hasDisconnectedPvpBlindBlocker(lobby)) {
		return false
	}

	const activePlayers = getLobbyActivePlayers(lobby)
	if (activePlayers.length === 0) {
		return false
	}

	const readyStarter = activePlayers.find(
		(player) =>
			player.isReady && player.readyBlindKind === 'pvp' && player.readyBlindRow,
	)
	if (!readyStarter || !readyStarter.readyBlindRow) {
		return false
	}

	if (
		!blindReadySatisfied(lobby, readyStarter, readyStarter.readyBlindRow, 'pvp')
	) {
		return false
	}

	return broadcastGlobalBlindStart(lobby)
}

export const tryStartPendingTeamBlindIfReady = (
	lobby: Client['lobby'],
	teamId?: number,
): boolean => {
	if (!lobby || lobby.lobbyType !== 'teams') {
		return false
	}

	const readyStarter = getLobbyActivePlayers(lobby).find((player) => {
		const playerTeamId = player.team ?? 1
		return (
			(teamId == null || playerTeamId === teamId) &&
			player.isReady &&
			player.readyBlindKind != null &&
			player.readyBlindKind !== 'pvp' &&
			player.readyBlindRow != null
		)
	})
	if (
		!readyStarter ||
		!readyStarter.readyBlindRow ||
		!readyStarter.readyBlindKind
	) {
		return false
	}

	const readyTeamId = readyStarter.team ?? 1
	if (hasDisconnectedTeamBlindBlocker(lobby, readyTeamId)) {
		return false
	}

	if (
		!blindReadySatisfied(
			lobby,
			readyStarter,
			readyStarter.readyBlindRow,
			readyStarter.readyBlindKind,
		)
	) {
		return false
	}

	return startTeamCoopBlindIfReady(
		readyStarter as Client,
		readyStarter.readyBlindKind,
	)
}

export const tryStartPendingBlindIfReady = (
	lobby: Client['lobby'],
): boolean => {
	return (
		tryStartPendingPvpBlindIfReady(lobby) ||
		tryStartPendingTeamBlindIfReady(lobby)
	)
}

export const readyBlindAction = (
	{ blindRow, blindKind, handsLeft }: ActionHandlerArgs<ActionReadyBlind>,
	client: Client,
) => {
	const [lobby] = getEnemies(client)
	if (!lobby) return
	if (!client.isInMatch) return
	const normalizedBlindRow = normalizeBlindRow(blindRow)
	const normalizedBlindKind = normalizeBlindKind(blindKind)
	if (
		!normalizedBlindRow ||
		!normalizedBlindKind ||
		!isBlindKindValidForRow(normalizedBlindRow, normalizedBlindKind)
	) {
		sendSystemError(client, 'Invalid blind ready target.')
		return
	}

	client.isReady = true
	client.readyBlindRow = normalizedBlindRow
	client.readyBlindKind = normalizedBlindKind
	client.readyBlindHandsLeft = normalizeStartedBlindHandsLeft(handsLeft)
	client.skipReadyBlindRow = null

	const allReady = blindReadySatisfied(
		lobby,
		client,
		normalizedBlindRow,
		normalizedBlindKind,
	)
	const isTeamsLobby = lobby.lobbyType === 'teams'
	const activeEnemies = getLobbyActivePlayers(lobby).filter(
		(player) => player.id !== client.id,
	)

	if (
		!isTeamsLobby &&
		!client.firstReady &&
		activeEnemies.every((enemy) => !enemy.isReady && !enemy.firstReady)
	) {
		client.firstReady = true
		lobby.sessionState.setFirstReadyAt(Date.now())
		sendMatchServerAction(client, { action: 'speedrun' })
	}

	if (!allReady) {
		return
	}

	if (
		normalizedBlindKind !== 'pvp' &&
		lobby.lobbyType === 'teams' &&
		hasDisconnectedTeamBlindBlocker(lobby, client.team ?? 1)
	) {
		return
	}

	if (startTeamCoopBlindIfReady(client, normalizedBlindKind)) {
		return
	}

	if (normalizedBlindKind === 'pvp' && hasDisconnectedPvpBlindBlocker(lobby)) {
		return
	}

	broadcastGlobalBlindStart(lobby)
}

export const unreadyBlindAction = (client: Client) => {
	if (client.lobby?.isInGame && !client.isInMatch) {
		return
	}
	pauseAnteTimerForUnreadyController(client)
	clearPendingBlindReadyState(client)
}
