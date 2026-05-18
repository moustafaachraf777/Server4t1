import type Lobby from '../Lobby.js'
import type { LobbyClient } from '../LobbyClient.js'
import type { LobbyPlayerWirePayload } from '../actions.js'
import { refreshLobbyNemesisAssignments } from '../lobbyNemesis.js'
import type { DisconnectedSlot } from '../lobbyReconnectState.js'
import { getLobbyDisconnectedSlots } from '../lobbyReconnectState.js'
import { getLobbyPlayerMap, getLobbyPlayers } from '../lobbyRosterState.js'
import { lobbyRequiresReady } from '../lobbyRules.js'
import { DISCONNECTED_LOCATION, getLobbySnapshotOverrides } from './shared.js'

const buildPlayerInfo = (
	player: LobbyClient | DisconnectedSlot['savedState'],
	includeLobbyReady: boolean,
	isDisconnected: boolean,
): LobbyPlayerWirePayload => {
	return {
		id: player.id,
		username: player.username,
		blindCol: player.blindCol,
		nemesisPlayerId: player.nemesisPlayerId ?? undefined,
		location: isDisconnected ? DISCONNECTED_LOCATION : player.location,
		modHash: player.modHash,
		isCached: player.isCached,
		...(includeLobbyReady ? { isReadyLobby: player.isReadyLobby } : {}),
		isOwner: player.isOwner,
		team: player.team ?? undefined,
		isTeamLocked: player.isTeamLocked,
		isInMatch: player.isInMatch,
		isDisconnected,
	}
}

export const buildPlayersInfo = (lobby: Lobby): LobbyPlayerWirePayload[] => {
	const players = getLobbyPlayers(lobby)
	const playerMap = getLobbyPlayerMap(lobby)
	const extendedLobby = getLobbySnapshotOverrides(lobby)

	refreshLobbyNemesisAssignments(
		lobby.code,
		lobby.lobbyType,
		playerMap,
		lobby.isInGame,
	)
	const includeLobbyReady =
		typeof extendedLobby.requiresLobbyReady === 'function'
			? extendedLobby.requiresLobbyReady()
			: lobbyRequiresReady(lobby)

	const connectedPlayers = players.map((player) =>
		buildPlayerInfo(player, includeLobbyReady, false),
	)
	const disconnectedPlayers = getLobbyDisconnectedSlots(lobby).map((slot) =>
		buildPlayerInfo(slot.savedState, includeLobbyReady, true),
	)

	return [...connectedPlayers, ...disconnectedPlayers]
}
