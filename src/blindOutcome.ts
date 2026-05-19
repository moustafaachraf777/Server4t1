import type Lobby from './Lobby.js'
import { shouldResolveBlindNow } from './blindScoring.js'
import { resolveBlindWinnersAndLosers } from './blindWinnerSelection.js'
import { loseLobbyTeamLife } from './lobbyPlayerState/lives.js'
import { getLobbyActivePlayers } from './lobbyPlayerState/queries.js'
import { resolveSoloEliminations, resolveTeamsGameOver } from './matchGameOver.js'
import { sendMatchServerAction } from './protocol/v2/index.js'

const loseTeamPvpLives = (
	lobby: Lobby,
	losers: ReturnType<typeof resolveBlindWinnersAndLosers>['losers'],
) => {
	const eliminatedTeamIds = new Set<number>()

	for (const loser of losers) {
		const teamId = loser.team ?? 1
		const remainingLives = loseLobbyTeamLife(lobby, teamId, 'pvp_result')
		if (remainingLives <= 0) {
			eliminatedTeamIds.add(teamId)
		}
	}

	return eliminatedTeamIds
}

export const tryResolveActiveBlind = (lobby: Lobby) => {
	const players = getLobbyActivePlayers(lobby)
	if (players.length === 0) {
		return false
	}

	if (!shouldResolveBlindNow(lobby, players)) {
		return false
	}

	const { winners, losers } = resolveBlindWinnersAndLosers(lobby, players)
	for (const player of players) {
		player.activeBlindStarted = false
	}
	const eliminatedTeamIds =
		lobby.lobbyType === 'teams' ? loseTeamPvpLives(lobby, losers) : null

	if (lobby.lobbyType !== 'teams') {
		for (const loser of losers) {
			loser.loseLife('pvp_result')
		}
	}

	if (lobby.lobbyType === 'teams') {
		for (const teamId of eliminatedTeamIds ?? []) {
			resolveTeamsGameOver(lobby, teamId)
			if (!lobby.isInGame) {
				return true
			}
		}

		if ((eliminatedTeamIds?.size ?? 0) === 0 && resolveTeamsGameOver(lobby)) {
			return true
		}
	} else {
		resolveSoloEliminations(lobby)
		if (!lobby.isInGame) {
			return true
		}
	}

	for (const player of players) {
		if (!player.isInMatch) {
			continue
		}
		player.firstReady = false
		const isWinner = winners.some((winner) => winner.id === player.id)
		sendMatchServerAction(player, { action: 'endPvP', lost: !isWinner })
	}

	return true
}
