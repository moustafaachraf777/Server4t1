import type { LobbyClient } from '../LobbyClient.js'

export type LobbyRosterContainer = {
	getPlayerMap?: () => ReadonlyMap<string, LobbyClient>
	getPlayers?: () => LobbyClient[]
	getPlayerCount?: () => number
	getFirstPlayer?: () => LobbyClient | undefined
	hasPlayer?: (playerId: string) => boolean
	getPlayer?: (playerId: string) => LobbyClient | undefined
	addPlayer?: (player: LobbyClient) => LobbyClient
	removePlayer?: (playerId: string) => boolean
	players?: Map<string, LobbyClient> | LobbyClient[]
	roster?: LobbyRosterContainer
}

export const buildPlayerMapFromArray = (players: LobbyClient[]) =>
	new Map(players.map((player) => [player.id, player] as const))

export const getLobbyRosterContainer = (lobby: unknown): LobbyRosterContainer =>
	lobby as LobbyRosterContainer
