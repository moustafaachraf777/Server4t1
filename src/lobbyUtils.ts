import type Client from './Client.js'
import type Lobby from './Lobby.js'
import { getLobbyActivePlayers } from './lobbyPlayerState/queries.js'
import { getLobbyPlayers } from './lobbyRosterState.js'

export const getEnemies = (client: Client): [Lobby | null, Client[]] => {
	const lobby = client.lobby
	if (!lobby) return [null, []]

	const players =
		lobby.isInGame && client.isInMatch
			? getLobbyActivePlayers(lobby)
			: lobby.isInGame
			  ? []
			  : getLobbyPlayers(lobby)
	const enemies = players.filter(
		(player) => player.id !== client.id,
	) as Client[]
	return [lobby, enemies]
}
