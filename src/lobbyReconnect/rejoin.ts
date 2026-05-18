import type Lobby from '../Lobby.js'
import { clearPendingBlindReadyState } from '../blindRules.js'
import {
	broadcastLobbyActionExcept,
	broadcastLobbyInfo,
} from '../lobbyBroadcasts.js'
import { getLobbyTeamLives } from '../lobbyPlayerState/queries.js'
import {
	buildSavedGameState,
	deleteLobbyDisconnectedSlot,
	findLobbyDisconnectedSlot,
	restoreSavedGameState,
} from '../lobbyReconnectState.js'
import { leaveLobbyClient } from '../lobbyDeparture.js'
import { removeLobbyByCode } from '../lobbyRegistry.js'
import {
	addLobbyPlayer,
	getLobbyPlayers,
	removeLobbyPlayer,
} from '../lobbyRosterState.js'
import { buildJoinedLobbyAction } from '../lobbySnapshots/actions.js'
import {
	sendLobbyServerAction,
	sendMatchServerAction,
} from '../protocol/v2/index.js'
import type { LobbyClient, SavedGameState } from './shared.js'

type ResolvedTeamBlindRejoinState = {
	lost: boolean
}

export const applyResolvedTeamBlindStateOnRejoin = (
	lobby: Lobby,
	client: LobbyClient,
	savedState: SavedGameState,
): ResolvedTeamBlindRejoinState | null => {
	if (
		lobby.lobbyType !== 'teams' ||
		!savedState.isInMatch ||
		!savedState.coopBlindActive
	) {
		return null
	}

	const teamId = client.team ?? 1
	if (!lobby.teamState.hasResolvedCoopTeam(teamId)) {
		return null
	}

	const currentTeamLives = getLobbyTeamLives(lobby, teamId)
	client.lives = currentTeamLives
	client.firstReady = false
	client.coopBlindActive = false
	clearPendingBlindReadyState(client)

	return {
		lost: currentTeamLives < savedState.lives,
	}
}

export const sendResolvedTeamBlindEndOnRejoin = (
	client: LobbyClient,
	resolvedTeamBlindState: ResolvedTeamBlindRejoinState | null,
) => {
	if (!resolvedTeamBlindState) {
		return
	}

	sendMatchServerAction(client, {
		action: 'endPvP',
		lost: resolvedTeamBlindState.lost,
	})
}

const restoreDisconnectedLobbyClient = (
	lobby: Lobby,
	client: LobbyClient,
	savedState: SavedGameState,
) => {
	if (client.lobby && client.lobby !== lobby) {
		leaveLobbyClient(client.lobby, client, removeLobbyByCode)
	}

	restoreSavedGameState(client, savedState)

	addLobbyPlayer(lobby, client)
	client.setLobby(lobby)

	if (client.isOwner) {
		lobby.sessionState.setOwnerId(client.id)
	}
}

const notifyLobbyRejoin = (lobby: Lobby, client: LobbyClient) => {
	sendLobbyServerAction(
		client,
		buildJoinedLobbyAction(lobby, client, 'rejoinedLobby'),
	)

	broadcastLobbyActionExcept(lobby, client.id, {
		action: 'enemyReconnected',
		playerId: client.id,
		username: client.username,
	})

	broadcastLobbyInfo(lobby)
}

export const rejoinLobbyClient = (
	lobby: Lobby,
	newClient: LobbyClient,
	reconnectToken: string,
): SavedGameState | null => {
	const slot = findLobbyDisconnectedSlot(
		lobby,
		(disconnectedSlot) =>
			disconnectedSlot.savedState.reconnectToken === reconnectToken,
	)

	const activeClient = slot
		? undefined
		: getLobbyPlayers(lobby).find(
				(player) =>
					player.id !== newClient.id &&
					player.reconnectToken === reconnectToken,
			)

	let savedState: SavedGameState
	if (slot) {
		savedState = slot.savedState
	} else {
		if (!activeClient) return null
		savedState = buildSavedGameState(activeClient)
	}
	if (newClient.lobby === lobby && newClient.id !== savedState.id) {
		return null
	}

	if (slot) {
		clearTimeout(slot.timer)
		deleteLobbyDisconnectedSlot(lobby, savedState.id)
	} else if (activeClient) {
		removeLobbyPlayer(lobby, activeClient.id)
		activeClient.setLobby(null)
	}

	restoreDisconnectedLobbyClient(lobby, newClient, savedState)
	notifyLobbyRejoin(lobby, newClient)
	return savedState
}
