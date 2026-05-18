import type Client from './Client.js'
import GameModes from './GameMode.js'
import Lobby from './Lobby.js'
import type {
	ActionCreateLobby,
	ActionHandlerArgs,
	ActionJoinLobby,
	ActionRejoinLobby,
	GameMode,
} from './actions.js'
import { sendInitialLobbyJoinedState } from './lobbyBroadcasts.js'
import { joinLobbyClient } from './lobbyMembership.js'
import { applyLobbyOptions } from './lobbyOptionUpdates.js'
import { sendLobbyMatchStateToPlayer } from './lobbyPlayerState/broadcasts.js'
import {
	applyResolvedTeamBlindStateOnRejoin,
	rejoinLobbyClient,
	sendResolvedTeamBlindEndOnRejoin,
} from './lobbyReconnect/rejoin.js'
import { getLobbyByCode } from './lobbyRegistry.js'
import { isValidLobbyType } from './lobbyTypes.js'
import { reconcileActiveMatchState } from './matchResolution.js'
import { sendSystemError, sendTeamServerAction } from './protocol/v2/index.js'
import {
	syncTeamDeckForClient,
	syncTeamHandLevelsForClient,
} from './teamCardSyncHandlers.js'

const isValidGameMode = (value: string): value is GameMode => value in GameModes

const syncJoinedLobbyClientState = (client: Client) => {
	syncTeamDeckForClient(client)
	syncTeamHandLevelsForClient(client)

	sendTeamServerAction(client, {
		action: 'moneyUpdate',
		money: client.money,
	})
}

export const createLobbyAction = (
	{ gameMode, lobbyType, options }: ActionHandlerArgs<ActionCreateLobby>,
	client: Client,
) => {
	if (!isValidGameMode(gameMode)) {
		sendSystemError(client, 'Invalid game mode.')
		return
	}

	if (!isValidLobbyType(lobbyType)) {
		sendSystemError(client, 'Invalid lobby type.')
		return
	}

	const lobby = new Lobby(client, gameMode, lobbyType, true)
	if (options && typeof options === 'object') {
		applyLobbyOptions(lobby, options, false)
	}
	sendInitialLobbyJoinedState(lobby, client)
}

export const joinLobbyAction = (
	{ code }: ActionHandlerArgs<ActionJoinLobby>,
	client: Client,
) => {
	const newLobby = getLobbyByCode(code)
	if (!newLobby) {
		sendSystemError(client, 'Lobby does not exist.')
		return
	}

	joinLobbyClient(newLobby, client)
	syncJoinedLobbyClientState(client)
}

export const rejoinLobbyAction = (
	{ code, reconnectToken }: ActionHandlerArgs<ActionRejoinLobby>,
	client: Client,
) => {
	const lobby = getLobbyByCode(code)
	if (!lobby) {
		sendSystemError(client, 'Lobby no longer exists.')
		return
	}

	const savedState = rejoinLobbyClient(lobby, client, reconnectToken)
	if (!savedState) {
		sendSystemError(
			client,
			'Could not rejoin lobby. Token invalid or slot expired.',
		)
		return
	}

	const resolvedTeamBlindState = applyResolvedTeamBlindStateOnRejoin(
		lobby,
		client,
		savedState,
	)
	syncJoinedLobbyClientState(client)
	sendLobbyMatchStateToPlayer(lobby, client)
	sendResolvedTeamBlindEndOnRejoin(client, resolvedTeamBlindState)
	reconcileActiveMatchState(lobby)
}
