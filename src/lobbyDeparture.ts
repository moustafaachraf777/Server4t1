import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'
import { tryStartPendingBlindIfReady } from './blindReadyHandlers.js'
import { pauseLobbyAnteTimerForControllerRelease } from './lobbyAnteTimerController.js'
import { broadcastLobbyInfo } from './lobbyBroadcasts.js'
import { setLobbyOwner } from './lobbyMembership.js'
import {
	deleteLobbyDisconnectedSlot,
	getLobbyDisconnectedSlot,
} from './lobbyReconnectState.js'
import {
	getLobbyFirstPlayer,
	getLobbyPlayer,
	getLobbyPlayerCount,
	removeLobbyPlayer,
} from './lobbyRosterState.js'
import { reconcileActiveMatchState } from './matchResolution.js'
import { clearPlayerLobbyMembership } from './playerState.js'
import { sendLobbyServerAction } from './protocol/v2/index.js'

const assignNextOwnerIfNeeded = (lobby: Lobby, departedPlayerId: string) => {
	if (departedPlayerId !== lobby.sessionState.ownerId) {
		return
	}

	const nextOwner = getLobbyFirstPlayer(lobby)
	if (!nextOwner) {
		return
	}

	setLobbyOwner(lobby, nextOwner.id)
}

const clearDisconnectedSlotIfPresent = (lobby: Lobby, playerId: string) => {
	const slot = getLobbyDisconnectedSlot(lobby, playerId)
	if (!slot) {
		return false
	}

	clearTimeout(slot.timer)
	deleteLobbyDisconnectedSlot(lobby, playerId)
	return true
}

const finalizeLobbyDepartureState = (
	lobby: Lobby,
	playerId: string,
	wasInMatch: boolean,
	removeEmptyLobby: (code: string) => void,
	options: {
		tryStartPendingBlind?: boolean
	} = {},
) => {
	const { tryStartPendingBlind = false } = options

	if (getLobbyPlayerCount(lobby) === 0) {
		removeEmptyLobby(lobby.code)
		return
	}

	assignNextOwnerIfNeeded(lobby, playerId)
	lobby.sessionState.deleteHandyExtensionAllowed(playerId)

	const departureResult = wasInMatch
		? reconcileActiveMatchState(lobby)
		: 'no_change'

	if (departureResult !== 'game_over') {
		broadcastLobbyInfo(lobby)
	}

	if (tryStartPendingBlind) {
		tryStartPendingBlindIfReady(lobby)
	}
}

const finalizePlayerDeparture = (
	lobby: Lobby,
	client: LobbyClient,
	removeEmptyLobby: (code: string) => void,
) => {
	const wasInMatch = client.isInMatch

	pauseLobbyAnteTimerForControllerRelease(lobby, client.id)
	clearDisconnectedSlotIfPresent(lobby, client.id)
	removeLobbyPlayer(lobby, client.id)
	clearPlayerLobbyMembership(client)

	finalizeLobbyDepartureState(lobby, client.id, wasInMatch, removeEmptyLobby)
}

const finalizeDisconnectedSlotDeparture = (
	lobby: Lobby,
	playerId: string,
	wasInMatch: boolean,
	removeEmptyLobby: (code: string) => void,
) => {
	if (!clearDisconnectedSlotIfPresent(lobby, playerId)) {
		return
	}

	finalizeLobbyDepartureState(lobby, playerId, wasInMatch, removeEmptyLobby, {
		tryStartPendingBlind: true,
	})
}

export const leaveLobbyClient = (
	lobby: Lobby,
	client: LobbyClient,
	removeEmptyLobby: (code: string) => void,
) => {
	finalizePlayerDeparture(lobby, client, removeEmptyLobby)
}

export const kickLobbyPlayer = (
	lobby: Lobby,
	playerId: string,
	removeEmptyLobby: (code: string) => void,
) => {
	const client = getLobbyPlayer(lobby, playerId)
	if (!client) {
		const disconnectedSlot = getLobbyDisconnectedSlot(lobby, playerId)
		if (!disconnectedSlot) {
			return
		}

		finalizeDisconnectedSlotDeparture(
			lobby,
			playerId,
			disconnectedSlot.savedState.isInMatch,
			removeEmptyLobby,
		)
		return
	}

	finalizePlayerDeparture(lobby, client, removeEmptyLobby)
	sendLobbyServerAction(client, {
		action: 'kickedFromLobby',
		message: 'You have been kicked from the lobby.',
	})
}
