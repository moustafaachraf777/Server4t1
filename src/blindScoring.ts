import { InsaneInt } from './InsaneInt.js'
import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'

export const sumScores = (players: LobbyClient[]) => {
	let total = new InsaneInt(0, 0, 0)
	for (const player of players) {
		total = total.add(player.score)
	}
	return total
}

export const buildTeamScoreSnapshot = (players: LobbyClient[]) => {
	const teamScores = new Map<number, InsaneInt>()
	const teamsWithHands = new Set<number>()

	for (const player of players) {
		const teamId = player.team ?? 1
		teamScores.set(
			teamId,
			(teamScores.get(teamId) ?? new InsaneInt(0, 0, 0)).add(player.score),
		)
		if (player.handsLeft > 0) {
			teamsWithHands.add(teamId)
		}
	}

	return { teamScores, teamsWithHands }
}

const divideScoreByCount = (totalScore: InsaneInt, count: number) => {
	return totalScore.div(new InsaneInt(0, Math.max(1, count), 0))
}

const canResolveBeatAverageEarlyForPlayers = (players: LobbyClient[]) => {
	const playersWithHands = players.filter((player) => player.handsLeft > 0)
	if (playersWithHands.length !== 1) {
		return false
	}

	const activePlayer = playersWithHands[0]
	const settledPlayers = players.filter(
		(player) => player.id !== activePlayer.id,
	)
	if (settledPlayers.length === 0) {
		return false
	}

	const averageScore = divideScoreByCount(sumScores(players), players.length)
	const activePlayerAboveAverage = activePlayer.score.greaterThan(averageScore)
	const everyoneElseBelowAverage = settledPlayers.every((player) =>
		averageScore.greaterThan(player.score),
	)

	return activePlayerAboveAverage && everyoneElseBelowAverage
}

const canResolveBeatAverageEarlyForTeams = (players: LobbyClient[]) => {
	const { teamScores, teamsWithHands } = buildTeamScoreSnapshot(players)

	if (teamsWithHands.size !== 1 || teamScores.size <= 1) {
		return false
	}

	const activeTeamId = teamsWithHands.values().next().value as number
	const activeTeamScore = teamScores.get(activeTeamId)
	if (!activeTeamScore) {
		return false
	}

	let totalTeamsScore = new InsaneInt(0, 0, 0)
	for (const score of teamScores.values()) {
		totalTeamsScore = totalTeamsScore.add(score)
	}

	const averageTeamScore = divideScoreByCount(totalTeamsScore, teamScores.size)
	const activeTeamAboveAverage = activeTeamScore.greaterThan(averageTeamScore)
	const everyOtherTeamBelowAverage = Array.from(teamScores.entries())
		.filter(([teamId]) => teamId !== activeTeamId)
		.every(([, score]) => averageTeamScore.greaterThan(score))

	return activeTeamAboveAverage && everyOtherTeamBelowAverage
}

const getTotalActiveHands = (players: LobbyClient[]) => {
	let totalHands = 0
	for (const player of players) {
		totalHands += Math.max(0, player.handsLeft)
	}
	return totalHands
}

export const shouldResolveBlindNow = (lobby: Lobby, players: LobbyClient[]) => {
	const isBeatAverageMode = lobby.options?.ffa_scoring_beat_average === true
	const totalActiveHands = getTotalActiveHands(players)

	if (totalActiveHands <= 0) {
		return true
	}

	if (isBeatAverageMode) {
		return lobby.lobbyType === 'teams'
			? canResolveBeatAverageEarlyForTeams(players)
			: canResolveBeatAverageEarlyForPlayers(players)
	}

	if (lobby.lobbyType === 'teams') {
		const { teamScores, teamsWithHands } = buildTeamScoreSnapshot(players)

		if (teamsWithHands.size === 1) {
			const activeTeamId = teamsWithHands.values().next().value
			let maxScore = new InsaneInt(0, 0, 0)
			let leadTeamId = -1

			for (const [teamId, teamScore] of teamScores.entries()) {
				if (teamScore.greaterThan(maxScore)) {
					maxScore = teamScore
					leadTeamId = teamId
				}
			}

			return leadTeamId === activeTeamId
		}

		return false
	}

	const playersWithHands = players.filter((player) => player.handsLeft > 0)
	if (playersWithHands.length !== 1) {
		return false
	}

	const activePlayer = playersWithHands[0]
	let maxScore = new InsaneInt(0, 0, 0)
	for (const player of players) {
		if (player.score.greaterThan(maxScore)) maxScore = player.score
	}

	return activePlayer.score.equalTo(maxScore)
}
