import type Lobby from '../Lobby.js'
import type { LifeLossReason } from '../actionServerMatch.js'
import type { LobbyClient } from '../LobbyClient.js'
import {
	buildLobbyAnteTimerAction,
	shouldIncludeLobbyAnteTimerTime,
} from '../lobbyAnteTimer.js'
import {
	broadcastLobbyAction,
	broadcastLobbyMatchAction,
} from '../lobbyBroadcasts.js'
import { buildEnemyInfoAction } from '../lobbySnapshots/actions.js'
import { sendMatchServerAction } from '../protocol/v2/index.js'
import { getLobbyActivePlayers, getLobbyActiveTeamPlayers } from './queries.js'
import { getLobbyPlayerStateOverrides } from './shared.js'

export const broadcastLobbyPlayerState = (
	lobby: Lobby,
	player: LobbyClient,
	lifeLoss?: { reason?: LifeLossReason; previousLives?: number },
) => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.broadcastPlayerState === 'function') {
		extendedLobby.broadcastPlayerState(player)
		return
	}

	if (lobby.isInGame && !player.isInMatch) {
		return
	}

	const action = buildEnemyInfoAction(lobby, player, lifeLoss)

	if (lobby.isInGame) {
		broadcastLobbyMatchAction(lobby, action)
		return
	}

	broadcastLobbyAction(lobby, action)
}

export const sendLobbyMatchStateToPlayer = (
	lobby: Lobby,
	recipient: LobbyClient,
) => {
	if (!lobby.isInGame || !recipient.isInMatch) {
		return
	}

	sendMatchServerAction(recipient, {
		action: 'playerInfo',
		lives: recipient.lives,
	})

	if (lobby.options?.timer) {
		sendMatchServerAction(
			recipient,
			buildLobbyAnteTimerAction(lobby, {
				includeTime: shouldIncludeLobbyAnteTimerTime(lobby),
			}),
		)
	}

	for (const player of getLobbyActivePlayers(lobby)) {
		if (player.id === recipient.id) {
			continue
		}

		sendMatchServerAction(recipient, buildEnemyInfoAction(lobby, player))
	}
}

export const broadcastLobbyMatchPlayerStates = (
	lobby: Lobby,
	players: readonly LobbyClient[] = getLobbyActivePlayers(lobby),
) => {
	for (const recipient of players) {
		if (!recipient.isInMatch) {
			continue
		}

		for (const player of players) {
			if (player.id === recipient.id) {
				continue
			}

			sendMatchServerAction(recipient, buildEnemyInfoAction(lobby, player))
		}
	}
}

export const broadcastLobbyTeamState = (
	lobby: Lobby,
	teamId: number,
	lifeLoss?: { reason?: LifeLossReason; previousLives?: number },
) => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.broadcastTeamState === 'function') {
		extendedLobby.broadcastTeamState(teamId)
		return
	}

	for (const player of getLobbyActiveTeamPlayers(lobby, teamId)) {
		broadcastLobbyPlayerState(lobby, player, lifeLoss)
	}
}
