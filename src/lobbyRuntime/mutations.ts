import type { GameMode, LobbyType } from '../actions.js'
import type { LobbyRuntimeCarrier } from './shared.js'
import { getLobbyRuntimeStateTarget } from './shared.js'

export const startLobbyGame = (lobby: LobbyRuntimeCarrier) => {
	if (typeof lobby.startGame === 'function') {
		lobby.startGame()
		return
	}

	getLobbyRuntimeStateTarget(lobby).isInGame = true
}

export const stopLobbyGame = (lobby: LobbyRuntimeCarrier) => {
	if (typeof lobby.stopGame === 'function') {
		lobby.stopGame()
		return
	}

	getLobbyRuntimeStateTarget(lobby).isInGame = false
}

export const setLobbyGameMode = (
	lobby: LobbyRuntimeCarrier,
	gameMode: GameMode,
) => {
	if (typeof lobby.setGameMode === 'function') {
		lobby.setGameMode(gameMode)
		return
	}

	getLobbyRuntimeStateTarget(lobby).gameMode = gameMode
}

export const setLobbyTypeState = (
	lobby: LobbyRuntimeCarrier,
	lobbyType: LobbyType,
) => {
	if (typeof lobby.setLobbyType === 'function') {
		lobby.setLobbyType(lobbyType)
		return
	}

	getLobbyRuntimeStateTarget(lobby).lobbyType = lobbyType
}

export const setLobbyOptionValue = (
	lobby: LobbyRuntimeCarrier,
	key: string,
	value: string | number | boolean,
) => {
	if (typeof lobby.setOptionValue === 'function') {
		lobby.setOptionValue(key, value)
		return
	}

	if (typeof lobby.runtimeState?.setOption === 'function') {
		lobby.runtimeState.setOption(key, value)
		return
	}

	getLobbyRuntimeStateTarget(lobby).options[key] = value
}
