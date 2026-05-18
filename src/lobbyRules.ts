import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'
import {
	DEFAULT_GROUP_LOBBY_PLAYERS,
	MAX_GROUP_LOBBY_PLAYERS,
	MIN_GROUP_LOBBY_PLAYERS,
} from './constants.js'
import { getLobbyPlayerCount, getLobbyPlayers } from './lobbyRosterState.js'
import { isHeadToHeadLobbyType, isTeamLobbyType } from './lobbyTypes.js'

export type LobbyStartBlockReason =
	| 'match_in_progress'
	| 'waiting_for_players'
	| 'waiting_for_guest_ready'
	| 'waiting_for_teams'
	| null

type LobbyRulesOverrides = {
	getMinimumGroupMaxPlayers?: () => number
	requiresLobbyReady?: () => boolean
	getLobbyTeamCount?: () => number
	getStartBlockReason?: () => LobbyStartBlockReason
	canStartGame?: () => boolean
}

const getLobbyRulesOverrides = (lobby: Lobby) =>
	lobby as Lobby & LobbyRulesOverrides

export const getMinimumGroupMaxPlayers = (lobby: Lobby): number => {
	const extendedLobby = getLobbyRulesOverrides(lobby)
	if (typeof extendedLobby.getMinimumGroupMaxPlayers === 'function') {
		return extendedLobby.getMinimumGroupMaxPlayers()
	}

	return Math.max(MIN_GROUP_LOBBY_PLAYERS, getLobbyPlayerCount(lobby))
}

export const getLobbyMaxPlayers = (lobby: Lobby): number => {
	if (isHeadToHeadLobbyType(lobby.lobbyType)) {
		return 2
	}

	const configured = Number.parseInt(
		String(lobby.options.max_players ?? DEFAULT_GROUP_LOBBY_PLAYERS),
		10,
	)

	if (!Number.isFinite(configured)) {
		return Math.max(
			DEFAULT_GROUP_LOBBY_PLAYERS,
			getMinimumGroupMaxPlayers(lobby),
		)
	}

	return Math.max(
		getMinimumGroupMaxPlayers(lobby),
		Math.min(MAX_GROUP_LOBBY_PLAYERS, configured),
	)
}

export const lobbyRequiresReady = (lobby: Lobby): boolean => {
	const extendedLobby = getLobbyRulesOverrides(lobby)
	if (typeof extendedLobby.requiresLobbyReady === 'function') {
		return extendedLobby.requiresLobbyReady()
	}

	return isHeadToHeadLobbyType(lobby.lobbyType)
}

export const getLobbyTeamCount = (
	lobby: Lobby,
	players?: LobbyClient[],
): number => {
	const extendedLobby = getLobbyRulesOverrides(lobby)
	if (
		players === undefined &&
		typeof extendedLobby.getLobbyTeamCount === 'function'
	) {
		return extendedLobby.getLobbyTeamCount()
	}

	const populatedTeams = new Set<number>()
	for (const player of players ?? getLobbyPlayers(lobby)) {
		populatedTeams.add(player.team ?? 1)
	}
	return populatedTeams.size
}

export const getLobbyStartBlockReason = (
	lobby: Lobby,
): LobbyStartBlockReason => {
	const extendedLobby = getLobbyRulesOverrides(lobby)
	if (typeof extendedLobby.getStartBlockReason === 'function') {
		return extendedLobby.getStartBlockReason()
	}

	if (lobby.isInGame) {
		return 'match_in_progress'
	}

	const players = getLobbyPlayers(lobby)

	if (lobbyRequiresReady(lobby)) {
		if (players.length !== 2) {
			return 'waiting_for_players'
		}

		return players.every((player) => player.isOwner || player.isReadyLobby)
			? null
			: 'waiting_for_guest_ready'
	}

	if (players.length < 2) {
		return 'waiting_for_players'
	}

	if (
		isTeamLobbyType(lobby.lobbyType) &&
		getLobbyTeamCount(lobby, players) < 2
	) {
		return 'waiting_for_teams'
	}

	return null
}

export const canLobbyStartGame = (lobby: Lobby): boolean => {
	const extendedLobby = getLobbyRulesOverrides(lobby)
	if (typeof extendedLobby.canStartGame === 'function') {
		return extendedLobby.canStartGame()
	}

	return getLobbyStartBlockReason(lobby) === null
}
