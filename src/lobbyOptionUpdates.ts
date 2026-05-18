import GameModes from './GameMode.js'
import type Lobby from './Lobby.js'
import type { GameMode, LobbyOptionsWirePayload } from './actions.js'
import { MAX_GROUP_LOBBY_PLAYERS } from './constants.js'
import { broadcastLobbyAction } from './lobbyBroadcasts.js'
import {
	normalizeLobbyOptionString,
	normalizeLobbyOptionValue,
} from './lobbyOptions.js'
import { getMinimumGroupMaxPlayers } from './lobbyRules.js'
import {
	getLobbyClientGamemodeKey,
	setLobbyGameMode,
	setLobbyOptionValue,
} from './lobbyRuntimeState.js'

const applyDerivedGameModeConstraints = (
	lobby: Lobby,
	normalizedOptions: { [key: string]: string | number | boolean },
) => {
	if (lobby.gameMode === 'survival') {
		setLobbyOptionValue(lobby, 'starting_lives', 1)
		setLobbyOptionValue(lobby, 'disable_live_and_timer_hud', true)
		normalizedOptions.starting_lives = 1
		normalizedOptions.disable_live_and_timer_hud = true
	}
}

export const applyLobbyOptions = (
	lobby: Lobby,
	options: LobbyOptionsWirePayload,
	shouldBroadcast = true,
) => {
	const normalizedOptions: { [key: string]: string | number | boolean } = {}

	for (const [key, value] of Object.entries(options)) {
		if (key === 'gamemode') {
			const rawGamemode = normalizeLobbyOptionString(value) ?? ''
			const normalizedGameMode = rawGamemode.replace(/^gamemode_mp_/, '')
			if (normalizedGameMode in GameModes) {
				setLobbyGameMode(lobby, normalizedGameMode as GameMode)
				normalizedOptions[key] = getLobbyClientGamemodeKey(lobby)
			}
			continue
		}

		const normalizedValue = normalizeLobbyOptionValue(key, value)
		if (normalizedValue === undefined) {
			continue
		}

		const finalValue =
			key === 'max_players' && typeof normalizedValue === 'number'
				? Math.max(
						getMinimumGroupMaxPlayers(lobby),
						Math.min(MAX_GROUP_LOBBY_PLAYERS, normalizedValue),
				  )
				: normalizedValue

		setLobbyOptionValue(lobby, key, finalValue)
		normalizedOptions[key] = finalValue
	}

	applyDerivedGameModeConstraints(lobby, normalizedOptions)

	if (shouldBroadcast) {
		broadcastLobbyAction(lobby, {
			action: 'lobbyOptions',
			options: {
				...normalizedOptions,
				gamemode: getLobbyClientGamemodeKey(lobby),
			},
		})
	}
}
