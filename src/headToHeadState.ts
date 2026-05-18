import type Client from './Client.js'
import type { LobbyClient } from './LobbyClient.js'
import { getLobbyPlayerCount, getLobbyPlayers } from './lobbyRosterState.js'
import { isHeadToHeadLobbyType } from './lobbyTypes.js'

export type HeadToHeadState = {
	lobby: NonNullable<Client['lobby']>
	owner: LobbyClient
	challenger: LobbyClient
	opponent: LobbyClient
}

export const getHeadToHeadLobbyState = (
	client: Client,
): HeadToHeadState | null => {
	const lobby = client.lobby
	if (
		!lobby ||
		!isHeadToHeadLobbyType(lobby.lobbyType) ||
		getLobbyPlayerCount(lobby) !== 2
	) {
		return null
	}

	const players = getLobbyPlayers(lobby)
	const owner = players.find((player) => player.isOwner)
	if (!owner) {
		return null
	}

	const challenger = players.find((player) => player.id !== owner.id)
	const opponent = players.find((player) => player.id !== client.id)
	if (!challenger || !opponent) {
		return null
	}

	return { lobby, owner, challenger, opponent }
}
