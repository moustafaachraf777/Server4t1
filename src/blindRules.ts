import type Lobby from './Lobby.js'
import type { LobbyClient } from './LobbyClient.js'
import type { BlindKind, BlindRow } from './actions.js'
import {
	getLobbyActivePlayers,
	getLobbyActiveTeamPlayers,
} from './lobbyPlayerState/queries.js'
import { getLobbyDisconnectedSlots } from './lobbyReconnectState.js'
import { isTeamLobbyType } from './lobbyTypes.js'

const VALID_BLIND_ROWS: BlindRow[] = ['Small', 'Big', 'Boss']
const VALID_BLIND_KINDS: BlindKind[] = ['small', 'big', 'boss', 'pvp']
const VALID_BLIND_KINDS_BY_ROW: Record<BlindRow, BlindKind[]> = {
	Small: ['small', 'pvp'],
	Big: ['big', 'pvp'],
	Boss: ['boss', 'pvp'],
}

export const clearPendingBlindReadyState = (player: LobbyClient) => {
	player.isReady = false
	player.readyBlindRow = null
	player.readyBlindKind = null
	player.readyBlindHandsLeft = null
	player.skipReadyBlindRow = null
}

export const normalizeBlindRow = (value: unknown): BlindRow | null => {
	if (typeof value !== 'string') {
		return null
	}

	return VALID_BLIND_ROWS.includes(value as BlindRow)
		? (value as BlindRow)
		: null
}

export const normalizeBlindKind = (value: unknown): BlindKind | null => {
	if (typeof value !== 'string') {
		return null
	}

	return VALID_BLIND_KINDS.includes(value as BlindKind)
		? (value as BlindKind)
		: null
}

export const isBlindKindValidForRow = (
	blindRow: BlindRow,
	blindKind: BlindKind,
) => {
	return VALID_BLIND_KINDS_BY_ROW[blindRow].includes(blindKind)
}

export const hasDisconnectedMatchBlocker = (lobby: Lobby): boolean => {
	return getLobbyDisconnectedSlots(lobby).some(
		(slot) => slot.savedState.isInMatch === true,
	)
}

export const hasDisconnectedPvpBlindBlocker = hasDisconnectedMatchBlocker

export const hasDisconnectedTeamBlindBlocker = (
	lobby: Lobby,
	teamId: number,
): boolean => {
	return getLobbyDisconnectedSlots(lobby).some(
		(slot) =>
			slot.savedState.isInMatch === true &&
			(slot.savedState.team ?? 1) === teamId,
	)
}

const isGlobalBlindKind = (lobby: Lobby): boolean => {
	return !isTeamLobbyType(lobby.lobbyType)
}

const getRequiredBlindReadyPlayers = (
	lobby: Lobby,
	client: LobbyClient,
	blindKind: BlindKind,
) => {
	if (isGlobalBlindKind(lobby) || blindKind === 'pvp') {
		return getLobbyActivePlayers(lobby)
	}

	return getLobbyActiveTeamPlayers(lobby, client.team ?? 1)
}

export const blindReadySatisfied = (
	lobby: Lobby,
	client: LobbyClient,
	blindRow: BlindRow,
	blindKind: BlindKind,
): boolean => {
	const requiredPlayers = getRequiredBlindReadyPlayers(lobby, client, blindKind)
	if (requiredPlayers.length === 0) {
		return false
	}

	return requiredPlayers.every(
		(player) =>
			player.isReady &&
			player.readyBlindRow === blindRow &&
			player.readyBlindKind === blindKind,
	)
}
