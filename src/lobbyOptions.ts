import type { LobbyOptionWireValue, LobbyType } from './actions.js'
import contractData from './lobbyOptionContract.json' with { type: 'json' }
import { isHeadToHeadLobbyType } from './lobbyTypes.js'

export interface LobbyOptions {
	back?: string
	challenge?: string
	cocktail?: string
	custom_seed?: string
	death_on_round_loss?: boolean
	different_decks?: boolean
	different_seeds?: boolean
	disable_live_and_timer_hud?: boolean
	forced_config?: boolean
	gold_on_life_loss?: boolean
	legacy_smallworld?: boolean
	max_players?: number
	ffa_scoring_beat_average?: boolean
	multiplayer_jokers?: boolean
	no_gold_on_round_loss?: boolean
	normal_bosses?: boolean
	preview_disabled?: boolean
	pvp_countdown_seconds?: number
	pvp_start_round?: number
	ruleset?: string
	showdown_starting_antes?: number
	sleeve?: string
	stake?: number
	starting_lives?: number
	the_order?: boolean
	timer?: boolean
	timer_base_seconds?: number
	timer_forgiveness?: number
	timer_increment_seconds?: number
	weekly?: string
	[key: string]: string | number | boolean | undefined
}

type LobbyOptionContract = {
	booleanKeys: string[]
	numericKeys: string[]
	stringKeys: string[]
	sharedDeckKeys: string[]
	baseDefaults: Record<string, string | number | boolean>
	groupLobbyDefaults: Record<string, string | number | boolean>
}

const LOBBY_OPTION_CONTRACT = contractData as LobbyOptionContract

export const BOOLEAN_LOBBY_OPTION_KEYS = new Set<string>(
	LOBBY_OPTION_CONTRACT.booleanKeys,
)

export const NUMERIC_LOBBY_OPTION_KEYS = new Set<string>(
	LOBBY_OPTION_CONTRACT.numericKeys,
)

export const STRING_LOBBY_OPTION_KEYS = new Set<string>(
	LOBBY_OPTION_CONTRACT.stringKeys,
)

const normalizeBooleanLobbyOption = (
	value: LobbyOptionWireValue | undefined,
): boolean | undefined => {
	if (typeof value === 'boolean') {
		return value
	}
	if (value === 'true') {
		return true
	}
	if (value === 'false') {
		return false
	}
	return undefined
}

const normalizeNumberLobbyOption = (
	value: LobbyOptionWireValue | undefined,
): number | undefined => {
	if (typeof value === 'number' && Number.isFinite(value)) {
		return Math.trunc(value)
	}
	if (typeof value === 'string') {
		const trimmed = value.trim()
		if (!trimmed) {
			return undefined
		}

		const parsed = Number.parseInt(trimmed, 10)
		if (Number.isFinite(parsed)) {
			return parsed
		}
	}
	return undefined
}

export const normalizeLobbyOptionString = (
	value: LobbyOptionWireValue | undefined,
): string | undefined => {
	if (typeof value === 'string') {
		return value
	}
	if (typeof value === 'number' || typeof value === 'boolean') {
		return String(value)
	}
	return undefined
}

export const normalizeLobbyOptionValue = (
	key: string,
	value: LobbyOptionWireValue | undefined,
): string | number | boolean | undefined => {
	if (BOOLEAN_LOBBY_OPTION_KEYS.has(key)) {
		return normalizeBooleanLobbyOption(value)
	}

	if (NUMERIC_LOBBY_OPTION_KEYS.has(key)) {
		return normalizeNumberLobbyOption(value)
	}

	if (STRING_LOBBY_OPTION_KEYS.has(key)) {
		return normalizeLobbyOptionString(value)
	}

	return undefined
}

const BASE_DEFAULT_LOBBY_OPTIONS = {
	...LOBBY_OPTION_CONTRACT.baseDefaults,
} as LobbyOptions

const GROUP_DEFAULT_LOBBY_OPTIONS = {
	...LOBBY_OPTION_CONTRACT.groupLobbyDefaults,
} as LobbyOptions

export const getDefaultLobbyOptions = (lobbyType: LobbyType): LobbyOptions => ({
	...BASE_DEFAULT_LOBBY_OPTIONS,
	...(isHeadToHeadLobbyType(lobbyType) ? {} : GROUP_DEFAULT_LOBBY_OPTIONS),
})
