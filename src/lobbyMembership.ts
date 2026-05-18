import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'
import {
	broadcastLobbyInfo,
	sendInitialLobbyJoinedState,
} from './lobbyBroadcasts.js'
import { attachFreshClientToLobby } from './lobbyClientAttachment.js'
import { getLobbyPlayer, getLobbyPlayerCount } from './lobbyRosterState.js'
import { getLobbyMaxPlayers } from './lobbyRules.js'
import { isHeadToHeadLobbyType } from './lobbyTypes.js'
import { sendSystemError } from './protocol/v2/index.js'

export const setLobbyOwner = (lobby: Lobby, playerId: string): boolean => {
	const newOwner = getLobbyPlayer(lobby, playerId)
	if (!newOwner) {
		return false
	}

	const currentOwner = getLobbyPlayer(lobby, lobby.sessionState.ownerId)
	if (currentOwner && currentOwner.id !== playerId) {
		currentOwner.isOwner = false
	}

	lobby.sessionState.setOwnerId(playerId)
	newOwner.isOwner = true
	return true
}

export const makeLobbyPlayerHost = (lobby: Lobby, playerId: string) => {
	if (!setLobbyOwner(lobby, playerId)) {
		return
	}

	broadcastLobbyInfo(lobby)
}

export const joinLobbyClient = (lobby: Lobby, client: LobbyClient) => {
	if (lobby.isInGame) {
		sendSystemError(client, 'The match has already started.')
		return
	}

	const maxPlayers = getLobbyMaxPlayers(lobby)
	if (getLobbyPlayerCount(lobby) >= maxPlayers) {
		sendSystemError(
			client,
			isHeadToHeadLobbyType(lobby.lobbyType)
				? '1v1 lobby is full (2 players max).'
				: `Lobby is full (${maxPlayers} players max)`,
		)
		return
	}

	attachFreshClientToLobby(lobby, client)
	sendInitialLobbyJoinedState(lobby, client)
}
