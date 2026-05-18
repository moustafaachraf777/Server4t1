import type { GameMode, LobbyType } from '../actions.js'
import type { LobbyOptions } from '../lobbyOptions.js'

export type LobbyRuntimeCarrier = {
	gameMode: GameMode
	lobbyType: LobbyType
	options: LobbyOptions
	isInGame: boolean
	getClientGamemodeKey?: () => string
	runtimeState?: {
		gameMode: GameMode
		lobbyType: LobbyType
		options: LobbyOptions
		isInGame: boolean
		getClientGamemodeKey?: () => string
		setOption?: (key: string, value: string | number | boolean) => unknown
	}
	startGame?: () => void
	stopGame?: () => void
	setGameMode?: (gameMode: GameMode) => void
	setLobbyType?: (lobbyType: LobbyType) => void
	setOptionValue?: (key: string, value: string | number | boolean) => unknown
}

export const getLobbyRuntimeStateTarget = (lobby: LobbyRuntimeCarrier) =>
	lobby.runtimeState ?? lobby
