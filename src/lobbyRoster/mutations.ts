import type { LobbyClient } from '../LobbyClient.js'
import { getLobbyRosterContainer } from './shared.js'

export const addLobbyPlayer = (lobby: unknown, player: LobbyClient) => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.addPlayer === 'function') {
		return candidate.addPlayer(player)
	}

	if (typeof candidate.roster?.addPlayer === 'function') {
		return candidate.roster.addPlayer(player)
	}

	if (candidate.players instanceof Map) {
		candidate.players.set(player.id, player)
		return player
	}

	if (Array.isArray(candidate.players)) {
		candidate.players.push(player)
		return player
	}

	return player
}

export const removeLobbyPlayer = (
	lobby: unknown,
	playerId: string,
): boolean => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.removePlayer === 'function') {
		return candidate.removePlayer(playerId)
	}

	if (typeof candidate.roster?.removePlayer === 'function') {
		return candidate.roster.removePlayer(playerId)
	}

	if (candidate.players instanceof Map) {
		return candidate.players.delete(playerId)
	}

	if (Array.isArray(candidate.players)) {
		const playerIndex = candidate.players.findIndex(
			(player: LobbyClient) => player.id === playerId,
		)
		if (playerIndex < 0) {
			return false
		}
		candidate.players.splice(playerIndex, 1)
		return true
	}

	return false
}
