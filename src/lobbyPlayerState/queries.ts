import type Lobby from '../Lobby.js'
import type { LobbyClient } from '../LobbyClient.js'
import { getLobbyPlayers } from '../lobbyRosterState.js'
import { getLobbyPlayerStateOverrides } from './shared.js'

export const getLobbyActivePlayers = (lobby: Lobby): LobbyClient[] => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.getActivePlayers === 'function') {
		return extendedLobby.getActivePlayers()
	}

	return getLobbyPlayers(lobby).filter((player) => player.isInMatch)
}

export const getLobbyActiveTeamPlayers = (
	lobby: Lobby,
	teamId: number,
): LobbyClient[] => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.getActiveTeamPlayers === 'function') {
		return extendedLobby.getActiveTeamPlayers(teamId)
	}

	return getLobbyActivePlayers(lobby).filter(
		(player) => (player.team ?? 1) === teamId,
	)
}

export const getLobbyTeamLives = (lobby: Lobby, teamId: number): number => {
	const extendedLobby = getLobbyPlayerStateOverrides(lobby)
	if (typeof extendedLobby.getTeamLives === 'function') {
		return extendedLobby.getTeamLives(teamId)
	}

	return lobby.teamState.getLives(teamId)
}
