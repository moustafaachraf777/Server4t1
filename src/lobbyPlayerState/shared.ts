import type Lobby from '../Lobby.js'
import type { LifeLossReason } from '../actionServerMatch.js'
import type { LobbyClient } from '../LobbyClient.js'

type LifeLossContext = { reason?: LifeLossReason; previousLives?: number }

export type LobbyPlayerStateOverrides = {
	getActivePlayers?: () => LobbyClient[]
	getActiveTeamPlayers?: (teamId: number) => LobbyClient[]
	getTeamLives?: (teamId: number) => number
	broadcastPlayerState?: (player: LobbyClient, lifeLoss?: LifeLossContext) => void
	broadcastTeamState?: (teamId: number, lifeLoss?: LifeLossContext) => void
	setTeamLives?: (teamId: number, lives: number, lifeLoss?: LifeLossContext) => void
	loseTeamLife?: (teamId: number, reason?: LifeLossReason) => number
	resetTeamLifeBlocker?: (teamId: number) => void
	setPlayersLives?: (lives: number) => void
}

export const getLobbyPlayerStateOverrides = (lobby: Lobby) =>
	lobby as Lobby & LobbyPlayerStateOverrides
