import type {
	GameMode,
	LobbyNemesisAssignmentWirePayload,
	LobbyOptionsWirePayload,
	LobbyPlayerWirePayload,
	LobbyType,
} from './actionShared.js'

export type ActionConnected = { action: 'connected' }
export type ActionError = { action: 'error'; message: string }
export type ActionKickedFromLobby = {
	action: 'kickedFromLobby'
	message: string
}
export type ActionJoinedLobby = {
	action: 'joinedLobby'
	code: string
	type: GameMode
	lobbyType: LobbyType
	reconnectToken?: string
	playerId: string
	options: LobbyOptionsWirePayload
	players: LobbyPlayerWirePayload[]
	isHost: boolean
	isInGame: boolean
}
export type ActionRejoinedLobby = {
	action: 'rejoinedLobby'
	code: string
	type: GameMode
	lobbyType: LobbyType
	reconnectToken: string
	playerId: string
	options: LobbyOptionsWirePayload
	players: LobbyPlayerWirePayload[]
	isHost: boolean
	isInGame: boolean
}
export type ActionEnemyDisconnected = {
	action: 'enemyDisconnected'
	timeout?: number
	username?: string
	playerId: string
}
export type ActionEnemyReconnected = {
	action: 'enemyReconnected'
	playerId: string
	username?: string
}
export type ActionLobbyInfo = {
	action: 'lobbyInfo'
	lobbyType: LobbyType
	players: LobbyPlayerWirePayload[]
	isHost: boolean
	isInGame: boolean
}
export type ActionLobbyPlayerTeam = {
	action: 'lobbyPlayerTeam'
	playerId: string
	team: number
}
export type ActionLobbyNemesisAssignments = {
	action: 'lobbyNemesisAssignments'
	assignments: LobbyNemesisAssignmentWirePayload[]
}
export type ActionLobbyOptions = {
	action: 'lobbyOptions'
	options: LobbyOptionsWirePayload
}
export type ActionRequestVersion = { action: 'version' }
export type ActionHandyMPExtensionLobbyEnabled = {
	action: 'handyMPExtensionLobbyEnabled'
	enabled: boolean
}

export type ActionServerLobby =
	| ActionConnected
	| ActionError
	| ActionKickedFromLobby
	| ActionJoinedLobby
	| ActionRejoinedLobby
	| ActionEnemyDisconnected
	| ActionEnemyReconnected
	| ActionLobbyInfo
	| ActionLobbyPlayerTeam
	| ActionLobbyNemesisAssignments
	| ActionLobbyOptions
	| ActionRequestVersion
	| ActionHandyMPExtensionLobbyEnabled
