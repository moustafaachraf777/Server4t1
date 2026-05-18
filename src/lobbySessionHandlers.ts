import type Client from './Client.js'
import type { ActionHandlerArgs, ActionUsername } from './actions.js'
import { broadcastLobbyInfo } from './lobbyBroadcasts.js'
import { lobbyRequiresReady } from './lobbyRules.js'
import { sendUtilityServerAction } from './protocol/v2/serverSend.js'

export const usernameAction = (
	{ username, blindCol, modHash }: ActionHandlerArgs<ActionUsername>,
	client: Client,
) => {
	client.username = username
	client.blindCol = Number.isFinite(blindCol)
		? Math.max(1, Math.min(25, Math.floor(blindCol as number)))
		: 1
	client.modHash = modHash

	if (client.lobby) {
		broadcastLobbyInfo(client.lobby)
	}
}

export const lobbyInfoAction = (client: Client) => {
	if (client.lobby) {
		broadcastLobbyInfo(client.lobby)
	}
}

export const readyLobbyAction = (client: Client) => {
	if (!client.lobby || !lobbyRequiresReady(client.lobby)) {
		return
	}

	client.isReadyLobby = true
	broadcastLobbyInfo(client.lobby)
}

export const unreadyLobbyAction = (client: Client) => {
	if (!client.lobby || !lobbyRequiresReady(client.lobby)) {
		return
	}

	client.isReadyLobby = false
	broadcastLobbyInfo(client.lobby)
}

export const keepAliveAction = (client: Client) => {
	sendUtilityServerAction(client, { action: 'keepAliveAck' })
}
