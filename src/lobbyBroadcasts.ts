import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'
import type {
	ActionHandyMPExtensionLobbyEnabled,
	ActionServerToClient,
} from './actions.js'
import { getLobbyActivePlayers } from './lobbyPlayerState/queries.js'
import { getLobbyPlayers } from './lobbyRosterState.js'
import {
	buildJoinedLobbyAction,
	buildLobbyInfoAction,
} from './lobbySnapshots/actions.js'
import { buildPlayersInfo } from './lobbySnapshots/players.js'
import { sendLobbyServerAction, sendServerAction } from './protocol/v2/index.js'

type LobbyBroadcastOverrides = {
	broadcastAction?: (action: ActionServerToClient) => void
	broadcastActionExcept?: (
		excludedPlayerId: string,
		action: ActionServerToClient,
	) => void
	broadcastMatchAction?: (action: ActionServerToClient) => void
	sendInitialJoinedState?: (player: LobbyClient) => void
	broadcastLobbyInfo?: () => void
}

const getLobbyBroadcastOverrides = (lobby: Lobby) =>
	lobby as Lobby & LobbyBroadcastOverrides

export const broadcastLobbyAction = (
	lobby: Lobby,
	action: ActionServerToClient,
) => {
	const extendedLobby = getLobbyBroadcastOverrides(lobby)
	if (typeof extendedLobby.broadcastAction === 'function') {
		extendedLobby.broadcastAction(action)
		return
	}

	for (const player of getLobbyPlayers(lobby)) {
		sendServerAction(player, action)
	}
}

export const broadcastLobbyActionExcept = (
	lobby: Lobby,
	excludedPlayerId: string,
	action: ActionServerToClient,
) => {
	const extendedLobby = getLobbyBroadcastOverrides(lobby)
	if (typeof extendedLobby.broadcastActionExcept === 'function') {
		extendedLobby.broadcastActionExcept(excludedPlayerId, action)
		return
	}

	for (const player of getLobbyPlayers(lobby)) {
		if (player.id !== excludedPlayerId) {
			sendServerAction(player, action)
		}
	}
}

export const broadcastLobbyMatchAction = (
	lobby: Lobby,
	action: ActionServerToClient,
) => {
	const extendedLobby = getLobbyBroadcastOverrides(lobby)
	if (typeof extendedLobby.broadcastMatchAction === 'function') {
		extendedLobby.broadcastMatchAction(action)
		return
	}

	for (const player of getLobbyActivePlayers(lobby)) {
		sendServerAction(player, action)
	}
}

export const sendInitialLobbyJoinedState = (
	lobby: Lobby,
	player: LobbyClient,
) => {
	const extendedLobby = getLobbyBroadcastOverrides(lobby)
	if (typeof extendedLobby.sendInitialJoinedState === 'function') {
		extendedLobby.sendInitialJoinedState(player)
		return
	}

	sendLobbyServerAction(
		player,
		buildJoinedLobbyAction(lobby, player, 'joinedLobby'),
	)
	broadcastLobbyInfo(lobby)
}

export const broadcastLobbyInfo = (lobby: Lobby) => {
	const extendedLobby = getLobbyBroadcastOverrides(lobby)
	if (typeof extendedLobby.broadcastLobbyInfo === 'function') {
		extendedLobby.broadcastLobbyInfo()
		return
	}

	const playersInfo = buildPlayersInfo(lobby)

	for (const player of getLobbyPlayers(lobby)) {
		sendLobbyServerAction(
			player,
			buildLobbyInfoAction(lobby, player, playersInfo),
		)
	}

	broadcastLobbyAction(lobby, {
		action: 'handyMPExtensionLobbyEnabled',
		enabled: lobby.sessionState.areAllHandyExtensionsEnabled(),
	} satisfies ActionHandyMPExtensionLobbyEnabled)
}
