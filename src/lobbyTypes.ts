export const LOBBY_TYPES = ['1v1', 'ffa', 'teams'] as const
export type LobbyType = (typeof LOBBY_TYPES)[number]

export const DEFAULT_LOBBY_TYPE: LobbyType = 'ffa'

export const isValidLobbyType = (value: string): value is LobbyType =>
	LOBBY_TYPES.includes(value as LobbyType)

export const isGroupLobbyType = (lobbyType: LobbyType): boolean =>
	lobbyType !== '1v1'

export const isHeadToHeadLobbyType = (lobbyType: LobbyType): boolean =>
	lobbyType === '1v1'

export const isTeamLobbyType = (lobbyType: LobbyType): boolean =>
	lobbyType === 'teams'
