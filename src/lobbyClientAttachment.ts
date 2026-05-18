import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'
import { preparePlayerForFreshLobbyAttachment } from './playerState.js'

type AttachFreshClientOptions = {
	isOwner?: boolean
}

export const attachFreshClientToLobby = (
	lobby: Lobby,
	client: LobbyClient,
	options: AttachFreshClientOptions = {},
) => {
	const { isOwner = false } = options

	preparePlayerForFreshLobbyAttachment(client, {
		isOwner,
		lobbyType: lobby.lobbyType,
	})
	lobby.roster.addPlayer(client)
	client.setLobby(lobby)
	lobby.sessionState.setHandyExtensionAllowed(client.id, false)
}
