import type Lobby from '../Lobby.js'
import type { LobbyClient } from '../LobbyClient.js'

export type LobbyPlayerStateOverrides = {
	getActivePlayers?: () => LobbyClient[]
	getActiveTeamPlayers?: (teamId: number) => LobbyClient[]
	getTeamLives?: (teamId: number) => number
	broadcastPlayerState?: (player: LobbyClient) => void
	broadcastTeamState?: (teamId: number) => void
	setTeamLives?: (teamId: number, lives: number) => void
	loseTeamLife?: (teamId: number) => number
	resetTeamLifeBlocker?: (teamId: number) => void
	setPlayersLives?: (lives: number) => void
}

export const getLobbyPlayerStateOverrides = (lobby: Lobby) =>
	lobby as Lobby & LobbyPlayerStateOverrides
