import type Lobby from './Lobby.js'
import { resetLobbyAnteTimer } from './lobbyAnteTimer.js'
import { broadcastLobbyInfo } from './lobbyBroadcasts.js'
import {
	getLobbyActivePlayers,
	getLobbyActiveTeamPlayers,
	getLobbyTeamLives,
} from './lobbyPlayerState/queries.js'
import { stopLobbyGame } from './lobbyRuntimeState.js'
import { sendEndgameServerAction } from './protocol/v2/index.js'
import { clearMatchState } from './roundUtils.js'

export const finalizeMatchResults = (
	lobby: Lobby,
	players: ReturnType<typeof getLobbyActivePlayers>,
	options?: {
		winners?: ReturnType<typeof getLobbyActivePlayers>
		losers?: ReturnType<typeof getLobbyActivePlayers>
	},
) => {
	resetLobbyAnteTimer(lobby)
	stopLobbyGame(lobby)
	clearMatchState(players)

	for (const winner of options?.winners ?? []) {
		sendEndgameServerAction(winner, { action: 'winGame' })
	}

	for (const loser of options?.losers ?? []) {
		sendEndgameServerAction(loser, { action: 'loseGame' })
	}

	broadcastLobbyInfo(lobby)
}

const finalizeSoloGameOver = (
	lobby: Lobby,
	players: ReturnType<typeof getLobbyActivePlayers>,
	winner: ReturnType<typeof getLobbyActivePlayers>[number] | undefined,
) => {
	finalizeMatchResults(lobby, players, {
		winners: winner ? [winner] : [],
		losers: players.filter((player) => player.id !== winner?.id),
	})
}

export const resolveSoloEliminations = (lobby: Lobby): boolean => {
	const players = getLobbyActivePlayers(lobby)
	const alivePlayers = players.filter((player) => player.lives > 0)

	if (alivePlayers.length <= 1) {
		finalizeSoloGameOver(lobby, players, alivePlayers[0])
		return true
	}

	const eliminatedPlayers = players.filter((player) => player.lives <= 0)
	if (eliminatedPlayers.length === 0) {
		return false
	}

	clearMatchState(eliminatedPlayers)
	for (const player of eliminatedPlayers) {
		sendEndgameServerAction(player, { action: 'loseGame' })
	}
	broadcastLobbyInfo(lobby)
	return true
}

export const getAliveTeamIds = (lobby: Lobby) => {
	const aliveTeams = new Set<number>()

	for (const player of getLobbyActivePlayers(lobby)) {
		const teamId = player.team ?? 1
		const teamLives =
			lobby.lobbyType === 'teams'
				? getLobbyTeamLives(lobby, teamId)
				: player.lives
		if (teamLives > 0) {
			aliveTeams.add(teamId)
		}
	}

	return aliveTeams
}

export const resolveTeamsGameOver = (
	lobby: Lobby,
	eliminatedTeamId?: number,
) => {
	const players = getLobbyActivePlayers(lobby)
	const aliveTeams = getAliveTeamIds(lobby)

	if (aliveTeams.size <= 1) {
		const winningTeamId = Array.from(aliveTeams)[0]
		finalizeMatchResults(lobby, players, {
			winners: players.filter(
				(player) =>
					winningTeamId !== undefined && (player.team ?? 1) === winningTeamId,
			),
			losers: players.filter(
				(player) =>
					winningTeamId === undefined || (player.team ?? 1) !== winningTeamId,
			),
		})
		return true
	}

	if (
		eliminatedTeamId !== undefined &&
		getLobbyTeamLives(lobby, eliminatedTeamId) <= 0
	) {
		const teamPlayers = getLobbyActiveTeamPlayers(lobby, eliminatedTeamId)
		clearMatchState(teamPlayers)
		for (const player of teamPlayers) {
			sendEndgameServerAction(player, { action: 'loseGame' })
		}

		const remainingAliveTeams = getAliveTeamIds(lobby)
		if (remainingAliveTeams.size <= 1) {
			const winningTeamId = Array.from(remainingAliveTeams)[0]
			finalizeMatchResults(lobby, players, {
				winners: players.filter(
					(player) => (player.team ?? 1) === winningTeamId,
				),
				losers: players.filter(
					(player) =>
						!teamPlayers.some((teamPlayer) => teamPlayer.id === player.id) &&
						(player.team ?? 1) !== winningTeamId,
				),
			})
		}

		if (lobby.isInGame) {
			broadcastLobbyInfo(lobby)
		}
		return true
	}

	return false
}
