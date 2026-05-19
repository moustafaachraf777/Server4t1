import type { AddressInfo } from 'node:net'
import type { InsaneInt } from './InsaneInt.js'
import type { LifeLossReason } from './actionServerMatch.js'
import type Lobby from './Lobby.js'
import type { ActionServerToClient, BlindKind, BlindRow } from './actions.js'
import type { ProtocolV2Envelope } from './protocol/v2/index.js'

export type ClientAddress = AddressInfo | Record<string, never>
export type SendFn = (action: ActionServerToClient) => void
export type SendProtocolV2Fn = (envelope: ProtocolV2Envelope) => void

export interface ClientIdentityState {
	id: string
}

export interface ClientProtocolSender {
	sendAction: SendFn
	sendProtocolV2: SendProtocolV2Fn
}

export interface ClientConnectionState
	extends ClientIdentityState,
		ClientProtocolSender {
	address: ClientAddress
}

export interface ClientReconnectState {
	reconnectToken: string
	isCached: boolean
}

export interface ClientLobbyPresenceState {
	username: string
	blindCol: number
	nemesisPlayerId: string | null
	modHash: string
	lobby: Lobby | null
	isReadyLobby: boolean
	team: number | null
	isTeamLocked: boolean
	isOwner: boolean
	setLobby(lobby: Lobby | null): void
}

export interface ClientBlindReadyState {
	isReady: boolean
	firstReady: boolean
	coopBlindActive: boolean
	skipReadyBlindRow: 'Small' | 'Big' | null
	readyBlindRow: BlindRow | null
	readyBlindKind: BlindKind | null
	readyBlindHandsLeft: number | null
	activeBlindStarted: boolean
}

export interface ClientMatchPresenceState extends ClientBlindReadyState {
	lives: number
	score: InsaneInt
	handsLeft: number
	ante: number
	skips: number
	furthestBlind: number
	money: number
	livesBlocker: boolean
	location: string
	isInMatch: boolean
	loseLife(reason?: LifeLossReason): void
	setLocation(location: string): void
}

export interface ServerClientState
	extends ClientConnectionState,
		ClientReconnectState,
		ClientLobbyPresenceState,
		ClientMatchPresenceState {}
