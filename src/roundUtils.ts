import type { LobbyClient } from './LobbyClient.js'
import { clearPlayerMatchParticipation } from './playerState.js'

export const clearMatchState = (players: LobbyClient[]) => {
	for (const player of players) {
		clearPlayerMatchParticipation(player)
	}
}
