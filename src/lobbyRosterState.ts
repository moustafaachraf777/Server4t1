import type { LobbyClient } from './LobbyClient.js'
export type { LobbyRosterContainer } from './lobbyRoster/shared.js'
export {
	addLobbyPlayer,
	removeLobbyPlayer,
} from './lobbyRoster/mutations.js'
export {
	getLobbyFirstPlayer,
	getLobbyPlayer,
	getLobbyPlayerCount,
	getLobbyPlayerMap,
	getLobbyPlayers,
	lobbyHasPlayer,
} from './lobbyRoster/queries.js'

export class LobbyRosterState {
	private players = new Map<string, LobbyClient>()

	getPlayerMap = (): ReadonlyMap<string, LobbyClient> => this.players

	getPlayers = (): LobbyClient[] =>
		Array.from(this.players.values()) as LobbyClient[]

	getPlayerCount = (): number => this.players.size

	getFirstPlayer = (): LobbyClient | undefined =>
		this.players.values().next().value as LobbyClient | undefined

	hasPlayer = (playerId: string): boolean => this.players.has(playerId)

	getPlayer = (playerId: string): LobbyClient | undefined =>
		this.players.get(playerId)

	addPlayer = (player: LobbyClient): LobbyClient => {
		this.players.set(player.id, player)
		return player
	}

	removePlayer = (playerId: string): boolean => this.players.delete(playerId)
}
