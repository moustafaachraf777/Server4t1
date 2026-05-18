import type Client from './Client.js'
import GameModes from './GameMode.js'
import type { ActionHandlerArgs, ActionLobbyOptions } from './actions.js'
import { clearLobbyEndGameSnapshots } from './endGame/snapshotStore.js'
import {
	resetLobbyAnteTimer,
	resetLobbyAnteTimerForgiveness,
} from './lobbyAnteTimer.js'
import { broadcastLobbyAction, broadcastLobbyInfo } from './lobbyBroadcasts.js'
import { applyLobbyOptions } from './lobbyOptionUpdates.js'
import { setLobbyPlayersLives } from './lobbyPlayerState/lives.js'
import { getLobbyPlayers } from './lobbyRosterState.js'
import {
	canLobbyStartGame,
	getLobbyStartBlockReason,
	lobbyRequiresReady,
} from './lobbyRules.js'
import { startLobbyGame } from './lobbyRuntimeState.js'
import { preparePlayerForMatchStart } from './playerState.js'
import { sendSystemError } from './protocol/v2/index.js'
import { generateSeed } from './utils.js'

export const startGameAction = (client: Client) => {
	const lobby = client.lobby

	if (!lobby || !client.isOwner) {
		return
	}

	if (!canLobbyStartGame(lobby)) {
		const startBlockReason = getLobbyStartBlockReason(lobby)
		sendSystemError(
			client,
			startBlockReason === 'match_in_progress'
				? 'Waiting for match to finish.'
				: startBlockReason === 'waiting_for_teams'
				  ? 'Assign players to at least two teams before starting.'
				  : 'Lobby is not ready to start yet.',
		)
		return
	}

	const lives = lobby.options.starting_lives
		? Number.parseInt(String(lobby.options.starting_lives), 10)
		: GameModes[lobby.gameMode].startingLives

	clearLobbyEndGameSnapshots(lobby)
	lobby.teamState.clearSyncCaches()

	for (const player of getLobbyPlayers(lobby)) {
		preparePlayerForMatchStart(player)
	}

	startLobbyGame(lobby)
	resetLobbyAnteTimer(lobby)
	resetLobbyAnteTimerForgiveness(lobby)
	broadcastLobbyAction(lobby, {
		action: 'startGame',
		deck: 'c_multiplayer_1',
		seed: lobby.options.different_seeds ? undefined : generateSeed(),
	})

	setLobbyPlayersLives(lobby, lives)

	if (lobbyRequiresReady(lobby)) {
		for (const player of getLobbyPlayers(lobby)) {
			if (!player.isOwner) {
				player.isReadyLobby = false
			}
		}
	}

	broadcastLobbyInfo(lobby)
}

export const stopGameAction = (client: Client) => {
	if (!client.lobby) {
		return
	}

	sendSystemError(client, 'Matches can no longer be stopped manually.')
}

export const lobbyOptionsAction = (
	{ options }: ActionHandlerArgs<ActionLobbyOptions>,
	client: Client,
) => {
	if (!client.lobby) {
		return
	}

	if (!client.isOwner) {
		sendSystemError(client, 'Only the host can change lobby options.')
		return
	}

	if (client.lobby.isInGame) {
		sendSystemError(client, 'Lobby options are locked once the match starts.')
		return
	}

	applyLobbyOptions(client.lobby, options ?? {})
}
