import { InsaneInt } from './InsaneInt.js'
import type { LobbyClient } from './LobbyClient.js'
import type { LobbyType } from './actions.js'
import { clearPendingBlindReadyState } from './blindRules.js'
import { DEFAULT_HANDS_PER_ROUND } from './constants.js'
import { isTeamLobbyType } from './lobbyTypes.js'

export const preparePlayerForMatchStart = (player: LobbyClient) => {
	player.isInMatch = true
	player.score = new InsaneInt(0, 0, 0)
	player.handsLeft = 0
	player.ante = 1
	player.skips = 0
	player.money = 0
	player.furthestBlind = 0
	player.livesBlocker = false
	clearPendingBlindReadyState(player)
	player.firstReady = false
	player.coopBlindActive = false
	player.activeBlindStarted = false
	player.setLocation('loc_selecting')
}

export const clearPlayerMatchParticipation = (player: LobbyClient) => {
	player.isInMatch = false
	player.livesBlocker = false
	clearPendingBlindReadyState(player)
	player.firstReady = false
	player.coopBlindActive = false
	player.activeBlindStarted = false
}

export const clearPlayerMatchRunStateForLobbyReturn = (
	player: LobbyClient,
) => {
	clearPlayerMatchParticipation(player)
	player.score = new InsaneInt(0, 0, 0)
	player.handsLeft = 0
	player.lives = 0
}

export const preparePlayerForFreshLobbyAttachment = (
	player: LobbyClient,
	options: { isOwner: boolean; lobbyType: LobbyType },
) => {
	clearPlayerMatchParticipation(player)
	player.score = new InsaneInt(0, 0, 0)
	player.handsLeft = DEFAULT_HANDS_PER_ROUND
	player.lives = 0
	player.ante = 1
	player.skips = 0
	player.furthestBlind = 0
	player.money = 0
	player.location = 'loc_selecting'
	player.activeBlindStarted = false
	player.isOwner = options.isOwner
	player.isReadyLobby = false
	player.isTeamLocked = false
	player.team = isTeamLobbyType(options.lobbyType) ? 1 : null
}

export const clearPlayerLobbyMembership = (player: LobbyClient) => {
	clearPlayerMatchParticipation(player)
	player.setLobby(null)
	player.isOwner = false
	player.isReadyLobby = false
	player.isTeamLocked = false
	player.team = null
}

export const normalizeStartedBlindHandsLeft = (handsLeft: unknown) => {
	const value = Number(handsLeft)
	if (!Number.isFinite(value)) {
		return DEFAULT_HANDS_PER_ROUND
	}

	return Math.max(0, Math.floor(value))
}

export const preparePlayerForStartedBlind = (
	player: LobbyClient,
	coopBlindActive = false,
	handsLeft: unknown = player.readyBlindHandsLeft,
) => {
	const startedBlindHandsLeft = normalizeStartedBlindHandsLeft(handsLeft)
	clearPendingBlindReadyState(player)
	player.score = new InsaneInt(0, 0, 0)
	player.handsLeft = startedBlindHandsLeft
	player.coopBlindActive = coopBlindActive
	player.activeBlindStarted = true
}
