import type { LobbyClient } from '../LobbyClient.js'
import { buildPlayerMapFromArray, getLobbyRosterContainer } from './shared.js'

export const getLobbyPlayerMap = (
	lobby: unknown,
): ReadonlyMap<string, LobbyClient> => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.getPlayerMap === 'function') {
		return candidate.getPlayerMap()
	}

	if (typeof candidate.roster?.getPlayerMap === 'function') {
		return candidate.roster.getPlayerMap()
	}

	if (candidate.players instanceof Map) {
		return candidate.players
	}

	if (Array.isArray(candidate.players)) {
		return buildPlayerMapFromArray(candidate.players)
	}

	return new Map()
}

export const getLobbyPlayers = (lobby: unknown): LobbyClient[] => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.getPlayers === 'function') {
		return candidate.getPlayers()
	}

	if (typeof candidate.roster?.getPlayers === 'function') {
		return candidate.roster.getPlayers()
	}

	if (candidate.players instanceof Map) {
		return Array.from(candidate.players.values())
	}

	if (Array.isArray(candidate.players)) {
		return candidate.players
	}

	return []
}

export const getLobbyPlayerCount = (lobby: unknown): number => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.getPlayerCount === 'function') {
		return candidate.getPlayerCount()
	}

	if (typeof candidate.roster?.getPlayerCount === 'function') {
		return candidate.roster.getPlayerCount()
	}

	return getLobbyPlayers(lobby).length
}

export const getLobbyFirstPlayer = (
	lobby: unknown,
): LobbyClient | undefined => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.getFirstPlayer === 'function') {
		return candidate.getFirstPlayer()
	}

	if (typeof candidate.roster?.getFirstPlayer === 'function') {
		return candidate.roster.getFirstPlayer()
	}

	return getLobbyPlayers(lobby)[0]
}

export const lobbyHasPlayer = (lobby: unknown, playerId: string): boolean => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.hasPlayer === 'function') {
		return candidate.hasPlayer(playerId)
	}

	if (typeof candidate.roster?.hasPlayer === 'function') {
		return candidate.roster.hasPlayer(playerId)
	}

	return getLobbyPlayerMap(lobby).has(playerId)
}

export const getLobbyPlayer = (
	lobby: unknown,
	playerId: string,
): LobbyClient | undefined => {
	const candidate = getLobbyRosterContainer(lobby)

	if (typeof candidate.getPlayer === 'function') {
		return candidate.getPlayer(playerId)
	}

	if (typeof candidate.roster?.getPlayer === 'function') {
		return candidate.roster.getPlayer(playerId)
	}

	return getLobbyPlayerMap(lobby).get(playerId)
}
