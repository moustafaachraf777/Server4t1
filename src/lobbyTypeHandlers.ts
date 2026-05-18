import type Client from './Client.js'
import type { ActionHandlerArgs, ActionSetLobbyType } from './actions.js'
import { clearPendingBlindReadyState } from './blindRules.js'
import { broadcastLobbyInfo } from './lobbyBroadcasts.js'
import { refreshLobbyNemesisAssignments } from './lobbyNemesis.js'
import { getLobbyPlayerMap, getLobbyPlayers } from './lobbyRosterState.js'
import { setLobbyTypeState } from './lobbyRuntimeState.js'
import {
	isGroupLobbyType,
	isTeamLobbyType,
	isValidLobbyType,
} from './lobbyTypes.js'
import { sendSystemError } from './protocol/v2/index.js'

const resetLobbyPlayersForGroupTypeSwitch = (
	lobby: NonNullable<Client['lobby']>,
) => {
	const defaultTeam = isTeamLobbyType(lobby.lobbyType) ? 1 : null
	for (const player of getLobbyPlayers(lobby)) {
		player.team = defaultTeam
		player.isReadyLobby = false
		player.isTeamLocked = false
		player.firstReady = false
		player.coopBlindActive = false
		clearPendingBlindReadyState(player)
	}

	lobby.teamState.clearAll()
	lobby.sessionState.clearFirstReadyAt()
}

export const setLobbyTypeAction = (
	{ lobbyType }: ActionHandlerArgs<ActionSetLobbyType>,
	client: Client,
) => {
	const lobby = client.lobby
	if (!lobby) {
		return
	}

	if (!client.isOwner) {
		sendSystemError(client, 'Only the host can change the lobby type.')
		return
	}

	if (lobby.isInGame) {
		sendSystemError(client, 'Lobby type is locked once the match starts.')
		return
	}

	if (
		!isValidLobbyType(lobbyType) ||
		!isGroupLobbyType(lobbyType) ||
		!isGroupLobbyType(lobby.lobbyType)
	) {
		sendSystemError(client, 'Only FFA and Teams lobbies can be switched here.')
		return
	}

	if (lobby.lobbyType === lobbyType) {
		return
	}

	setLobbyTypeState(lobby, lobbyType)
	resetLobbyPlayersForGroupTypeSwitch(lobby)
	refreshLobbyNemesisAssignments(
		lobby.code,
		lobby.lobbyType,
		getLobbyPlayerMap(lobby),
		lobby.isInGame,
	)
	broadcastLobbyInfo(lobby)
}
