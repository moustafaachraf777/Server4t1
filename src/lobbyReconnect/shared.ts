import type { InsaneInt } from '../InsaneInt.js'
import type { LobbyClient } from '../LobbyClient.js'
import type { BlindKind, BlindRow } from '../actions.js'
import type { LobbyReconnectStore } from './slots.js'

/** How long to keep a disconnected player's slot reserved (ms) */
export const RECONNECT_GRACE_PERIOD = 120000

export interface SavedGameState {
	id: string
	reconnectToken: string
	lives: number
	score: InsaneInt
	handsLeft: number
	ante: number
	skips: number
	furthestBlind: number
	money: number
	isReady: boolean
	firstReady: boolean
	isReadyLobby: boolean
	livesBlocker: boolean
	location: string
	username: string
	blindCol: number
	nemesisPlayerId: string | null
	modHash: string
	team: number | null
	isTeamLocked: boolean
	coopBlindActive: boolean
	activeBlindStarted: boolean
	skipReadyBlindRow: LobbyClient['skipReadyBlindRow']
	readyBlindRow: BlindRow | null
	readyBlindKind: BlindKind | null
	isCached: boolean
	isOwner: boolean
	isInMatch: boolean
}

export interface DisconnectedSlot {
	timer: ReturnType<typeof setTimeout>
	savedState: SavedGameState
}

export type LobbyReconnectCarrier = {
	getDisconnectedSlot?: (playerId: string) => DisconnectedSlot | undefined
	setDisconnectedSlot?: (
		playerId: string,
		slot: DisconnectedSlot,
	) => DisconnectedSlot | undefined
	deleteDisconnectedSlot?: (playerId: string) => boolean
	findDisconnectedSlot?: (
		predicate: (slot: DisconnectedSlot) => boolean,
	) => DisconnectedSlot | undefined
	getDisconnectedSlots?: () => DisconnectedSlot[]
	disconnectedSlots?: LobbyReconnectStore
}

export type { LobbyClient }
