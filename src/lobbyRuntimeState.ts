import type { GameMode, LobbyType } from './actions.js'
import { type LobbyOptions, getDefaultLobbyOptions } from './lobbyOptions.js'
import type { LobbyRuntimeCarrier } from './lobbyRuntime/shared.js'
export type { LobbyRuntimeCarrier } from './lobbyRuntime/shared.js'
export {
	setLobbyGameMode,
	setLobbyOptionValue,
	setLobbyTypeState,
	startLobbyGame,
	stopLobbyGame,
} from './lobbyRuntime/mutations.js'

export const getLobbyClientGamemodeKey = (lobby: LobbyRuntimeCarrier) => {
	if (typeof lobby.getClientGamemodeKey === 'function') {
		return lobby.getClientGamemodeKey()
	}

	if (typeof lobby.runtimeState?.getClientGamemodeKey === 'function') {
		return lobby.runtimeState.getClientGamemodeKey()
	}

	return `gamemode_mp_${lobby.gameMode}`
}

export class LobbyRuntimeState {
	private _gameMode: GameMode
	private _lobbyType: LobbyType
	private _options: LobbyOptions
	private _isInGame = false

	constructor(gameMode: GameMode, lobbyType: LobbyType) {
		this._gameMode = gameMode
		this._lobbyType = lobbyType
		this._options = getDefaultLobbyOptions(lobbyType)
	}

	get gameMode() {
		return this._gameMode
	}

	set gameMode(gameMode: GameMode) {
		this._gameMode = gameMode
	}

	getClientGamemodeKey = () => `gamemode_mp_${this._gameMode}`

	get lobbyType() {
		return this._lobbyType
	}

	set lobbyType(lobbyType: LobbyType) {
		this._lobbyType = lobbyType
	}

	get options() {
		return this._options
	}

	setOption = (key: string, value: string | number | boolean) => {
		this._options[key] = value
		return value
	}

	get isInGame() {
		return this._isInGame
	}

	set isInGame(isInGame: boolean) {
		this._isInGame = isInGame
	}
}
