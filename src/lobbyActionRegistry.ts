import {
	handyMPExtensionDisableAction,
	handyMPExtensionEnableAction,
	syncClientAction,
	versionAction,
} from './actionMetaHandlers.js'
import type { ActionHandlers } from './actions.js'
import {
	createLobbyAction,
	joinLobbyAction,
	rejoinLobbyAction,
} from './lobbyEntryHandlers.js'
import {
	disconnectFromLobbyAction,
	kickPlayerAction,
	leaveLobbyAction,
	makePlayerHostAction,
} from './lobbyModerationHandlers.js'
import {
	keepAliveAction,
	lobbyInfoAction,
	readyLobbyAction,
	unreadyLobbyAction,
	usernameAction,
} from './lobbySessionHandlers.js'
import { setLobbyTypeAction } from './lobbyTypeHandlers.js'
import { returnToLobbyAction } from './matchExitHandlers.js'
import { setTeamAction, setTeamLockAction } from './teamHandlers.js'

export const lobbyActionHandlers = {
	username: usernameAction,
	createLobby: createLobbyAction,
	joinLobby: joinLobbyAction,
	rejoinLobby: rejoinLobbyAction,
	lobbyInfo: lobbyInfoAction,
	leaveLobby: leaveLobbyAction,
	returnToLobby: returnToLobbyAction,
	kickPlayer: kickPlayerAction,
	makePlayerHost: makePlayerHostAction,
	setLobbyType: setLobbyTypeAction,
	setTeam: setTeamAction,
	setTeamLock: setTeamLockAction,
	readyLobby: readyLobbyAction,
	unreadyLobby: unreadyLobbyAction,
	keepAlive: keepAliveAction,
	version: versionAction,
	syncClient: syncClientAction,
	handyMPExtensionEnable: handyMPExtensionEnableAction,
	handyMPExtensionDisable: handyMPExtensionDisableAction,
} satisfies Partial<ActionHandlers>

export { disconnectFromLobbyAction }
