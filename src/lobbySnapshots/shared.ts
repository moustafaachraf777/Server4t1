import type Lobby from '../Lobby.js'
import type { LobbyClient } from '../LobbyClient.js'
import type { ActionJoinedLobby, ActionRejoinedLobby } from '../actions.js'

export const DISCONNECTED_LOCATION = 'loc_disconnected'

export type LobbySnapshotOverrides = {
	requiresLobbyReady?: () => boolean
	buildJoinedLobbyAction?: (
		player: LobbyClient,
		action: 'joinedLobby' | 'rejoinedLobby',
	) => ActionJoinedLobby | ActionRejoinedLobby
}

export const getLobbySnapshotOverrides = (lobby: Lobby) =>
	lobby as Lobby & LobbySnapshotOverrides
