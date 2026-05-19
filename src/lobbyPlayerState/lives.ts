import type Lobby from '../Lobby.js'
import type { LifeLossReason } from '../actionServerMatch.js'
import { clearPendingBlindReadyState } from '../blindRules.js'
import { getLobbyPlayers } from '../lobbyRosterState.js'
import { sendMatchServerAction } from '../protocol/v2/index.js'
import {
	broadcastLobbyPlayerState,
	broadcastLobbyTeamState,
} from './broadcasts.js'
import { getLobbyActiveTeamPlayers, getLobbyTeamLives } from './queries.js'
import { getLobbyPlayerStateOverrides } from './shared.js'

export const setLobbyTeamLives = (
	lobby: Lobby,
	teamId: number,
	lives: number,
	lifeLoss?: { reason?: LifeLossReason; previousLives?: number },
) => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.setTeamLives === 'function') {
		extendedLobby.setTeamLives(teamId, lives, lifeLoss)
		return
	}

	lobby.teamState.setLives(teamId, lives)

	for (const player of getLobbyActiveTeamPlayers(lobby, teamId)) {
		const previousPlayerLives = player.lives
		player.lives = lives
		sendMatchServerAction(player, {
			action: 'playerInfo',
			lives,
			team: teamId,
			...(lifeLoss?.reason && lives < previousPlayerLives
				? {
						lifeLossReason: lifeLoss.reason,
						previousLives: previousPlayerLives,
					}
				: {}),
		})
	}

	broadcastLobbyTeamState(lobby, teamId, lifeLoss)
}

export const loseLobbyTeamLife = (
	lobby: Lobby,
	teamId: number,
	reason?: LifeLossReason,
) => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.loseTeamLife === 'function') {
		return extendedLobby.loseTeamLife(teamId, reason)
	}

	if (lobby.teamState.hasLifeBlocker(teamId)) {
		return getLobbyTeamLives(lobby, teamId)
	}

	const previousLives = getLobbyTeamLives(lobby, teamId)
	const nextLives = Math.max(previousLives - 1, 0)
	lobby.teamState.addLifeBlocker(teamId)
	setLobbyTeamLives(lobby, teamId, nextLives, { reason, previousLives })
	return nextLives
}

export const resetLobbyTeamLifeBlocker = (lobby: Lobby, teamId: number) => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.resetTeamLifeBlocker === 'function') {
		extendedLobby.resetTeamLifeBlocker(teamId)
		return
	}

	lobby.teamState.deleteLifeBlocker(teamId)
}

export const setLobbyPlayersLives = (lobby: Lobby, lives: number) => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.setPlayersLives === 'function') {
		extendedLobby.setPlayersLives(lives)
		return
	}

	lobby.teamState.clearMatchState()

	if (lobby.lobbyType === 'teams') {
		const activeTeams = new Set<number>()
		for (const player of getLobbyPlayers(lobby)) {
			activeTeams.add(player.team ?? 1)
		}
		for (const teamId of activeTeams) {
			lobby.teamState.setLives(teamId, lives)
		}
	}

	for (const player of getLobbyPlayers(lobby)) {
		player.coopBlindActive = false
		clearPendingBlindReadyState(player)
		player.lives = lives
		sendMatchServerAction(player, { action: 'playerInfo', lives })
	}

	for (const player of getLobbyPlayers(lobby)) {
		broadcastLobbyPlayerState(lobby, player)
	}
}
