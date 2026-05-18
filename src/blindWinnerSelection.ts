import { InsaneInt } from './InsaneInt.js'
import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'
import { buildTeamScoreSnapshot, sumScores } from './blindScoring.js'

const highestScore = (scores: Iterable<InsaneInt>) => {
	let highest = new InsaneInt(0, 0, 0)
	for (const score of scores) {
		if (score.greaterThan(highest)) highest = score
	}
	return highest
}

const resolveWinningTeams = (
	players: LobbyClient[],
	isBeatAverageMode: boolean,
) => {
	const { teamScores } = buildTeamScoreSnapshot(players)

	if (isBeatAverageMode) {
		let totalTeamsScore = new InsaneInt(0, 0, 0)
		for (const teamScore of teamScores.values()) {
			totalTeamsScore = totalTeamsScore.add(teamScore)
		}

		const teamCount = teamScores.size || 1
		const avgTeamScore = totalTeamsScore.div(new InsaneInt(0, teamCount, 0))

		const winningTeamIds = new Set<number>()
		for (const [teamId, teamScore] of teamScores.entries()) {
			if (teamScore.greaterThan(avgTeamScore)) winningTeamIds.add(teamId)
		}

		if (winningTeamIds.size === 0) {
			const maxScore = highestScore(teamScores.values())
			for (const [teamId, teamScore] of teamScores.entries()) {
				if (teamScore.equalTo(maxScore)) winningTeamIds.add(teamId)
			}
		}

		return {
			winners: players.filter((player) => winningTeamIds.has(player.team ?? 1)),
			losers: players.filter((player) => !winningTeamIds.has(player.team ?? 1)),
		}
	}

	const maxTeamScore = highestScore(teamScores.values())
	const winningTeamIds = new Set<number>()
	for (const [teamId, teamScore] of teamScores.entries()) {
		if (teamScore.equalTo(maxTeamScore)) {
			winningTeamIds.add(teamId)
		}
	}

	return {
		winners: players.filter((player) => winningTeamIds.has(player.team ?? 1)),
		losers: players.filter((player) => !winningTeamIds.has(player.team ?? 1)),
	}
}

const resolveWinningPlayers = (
	players: LobbyClient[],
	isBeatAverageMode: boolean,
) => {
	if (isBeatAverageMode) {
		const totalScore = sumScores(players)
		const playerCount = players.length || 1
		const avgScore = totalScore.div(new InsaneInt(0, playerCount, 0))

		let winners = players.filter((player) => player.score.greaterThan(avgScore))
		let losers = players.filter((player) => !player.score.greaterThan(avgScore))

		if (winners.length === 0) {
			const maxScore = highestScore(players.map((player) => player.score))
			winners = players.filter((player) => player.score.equalTo(maxScore))
			losers = players.filter((player) => player.score.lessThan(maxScore))
		}

		return { winners, losers }
	}

	const maxScore = highestScore(players.map((player) => player.score))
	return {
		winners: players.filter((player) => player.score.equalTo(maxScore)),
		losers: players.filter((player) => player.score.lessThan(maxScore)),
	}
}

export const resolveBlindWinnersAndLosers = (
	lobby: Lobby,
	players: LobbyClient[],
) => {
	const isBeatAverageMode = lobby.options?.ffa_scoring_beat_average === true
	return lobby.lobbyType === 'teams'
		? resolveWinningTeams(players, isBeatAverageMode)
		: resolveWinningPlayers(players, isBeatAverageMode)
}
