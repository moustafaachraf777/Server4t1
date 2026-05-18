import type Lobby from '../Lobby.js'
import type { LobbyClient } from '../LobbyClient.js'
import { tryStartPendingBlindIfReady } from '../blindReadyHandlers.js'
import { pauseLobbyAnteTimerForControllerRelease } from '../lobbyAnteTimerController.js'
import { broadcastLobbyAction, broadcastLobbyInfo } from '../lobbyBroadcasts.js'
import { leaveLobbyClient } from '../lobbyDeparture.js'
import {
	buildSavedGameState,
	deleteLobbyDisconnectedSlot,
	setLobbyDisconnectedSlot,
} from '../lobbyReconnectState.js'
import { removeLobbyByCode } from '../lobbyRegistry.js'
import {
	getLobbyPlayerCount,
	lobbyHasPlayer,
	removeLobbyPlayer,
} from '../lobbyRosterState.js'
import { RECONNECT_GRACE_PERIOD } from './shared.js'

const expireDisconnectedLobbyClient = (lobby: Lobby, client: LobbyClient) => {
	console.log(`Reconnect grace period expired for lobby ${lobby.code}`)
	deleteLobbyDisconnectedSlot(lobby, client.id)
	leaveLobbyClient(lobby, client, removeLobbyByCode)
	tryStartPendingBlindIfReady(lobby)
}

const reserveDisconnectedLobbyClient = (lobby: Lobby, client: LobbyClient) => {
	console.log(
		`Player ${client.id} disconnected from lobby ${
			lobby.code
		}, reserving slot for ${
			RECONNECT_GRACE_PERIOD / 1000
		}s (saving state: lives=${client.lives}, score=${client.score}, ante=${
			client.ante
		})`,
	)

	const timer = setTimeout(() => {
		expireDisconnectedLobbyClient(lobby, client)
	}, RECONNECT_GRACE_PERIOD)

	setLobbyDisconnectedSlot(lobby, client.id, {
		timer,
		savedState: buildSavedGameState(client),
	})
}

const notifyLobbyDisconnect = (lobby: Lobby, client: LobbyClient) => {
	broadcastLobbyAction(lobby, {
		action: 'enemyDisconnected',
		username: client.username,
		timeout: RECONNECT_GRACE_PERIOD / 1000,
		playerId: client.id,
	})
	broadcastLobbyInfo(lobby)
}

export const disconnectLobbyClient = (lobby: Lobby, client: LobbyClient) => {
	if (!lobbyHasPlayer(lobby, client.id)) return

	if (!lobby.isInGame || getLobbyPlayerCount(lobby) <= 1) {
		leaveLobbyClient(lobby, client, removeLobbyByCode)
		return
	}

	pauseLobbyAnteTimerForControllerRelease(lobby, client.id)
	reserveDisconnectedLobbyClient(lobby, client)
	removeLobbyPlayer(lobby, client.id)
	client.setLobby(null)
	notifyLobbyDisconnect(lobby, client)
}
