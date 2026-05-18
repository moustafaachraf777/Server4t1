import type Client from './Client.js'
import type { ActionEnemyLocation } from './actions.js'
import type { LobbyClient } from './LobbyClient.js'
import {
	broadcastLobbyAction,
	broadcastLobbyMatchAction,
} from './lobbyBroadcasts.js'
import { broadcastLobbyPlayerState } from './lobbyPlayerState/broadcasts.js'
import { sendMatchServerAction } from './protocol/v2/index.js'

export const setClientLocation = (client: Client, location: string) => {
	client.location = location
	const lobby = client.lobby
	if (!lobby) {
		return
	}

	const action: ActionEnemyLocation = {
		action: 'enemyLocation',
		playerId: client.id,
		username: client.username,
		location: client.location,
	}

	if (lobby.isInGame) {
		if (client.isInMatch) {
			broadcastLobbyMatchAction(lobby, action)
		}
		return
	}

	broadcastLobbyAction(lobby, action)
}

export const loseClientLife = (client: LobbyClient) => {
	if (client.livesBlocker) {
		return
	}

	client.lives = Math.max(0, client.lives - 1)
	client.livesBlocker = true
	sendMatchServerAction(client, {
		action: 'playerInfo',
		lives: client.lives,
	})
	if (client.lobby) {
		broadcastLobbyPlayerState(client.lobby, client)
	}
}
