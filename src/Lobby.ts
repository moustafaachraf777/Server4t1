import type { LobbyClient } from './LobbyClient.js'
import type { GameMode, LobbyType } from './actions.js'
import {
	type EndGameSnapshot,
	LobbyEndGameSnapshotStore,
} from './endGame/snapshotStore.js'
import { LobbyAnteTimerState } from './lobbyAnteTimer.js'
import { sendInitialLobbyJoinedState } from './lobbyBroadcasts.js'
import { attachFreshClientToLobby } from './lobbyClientAttachment.js'
import {
	type DisconnectedSlot,
	LobbyReconnectStore,
} from './lobbyReconnectState.js'
import { allocateLobbyCode, registerLobby } from './lobbyRegistry.js'
import { LobbyRosterState } from './lobbyRosterState.js'
import { LobbyRuntimeState } from './lobbyRuntimeState.js'
import { LobbySessionState } from './lobbySessionState.js'
import { LobbyTeamState } from './lobbyTeamState.js'
import { DEFAULT_LOBBY_TYPE } from './lobbyTypes.js'

class Lobby {
	code: string
	/** Connected lobby players and lookup state */
	roster = new LobbyRosterState()
	/** Game mode, lobby type, options, and in-game match state */
	runtimeState: LobbyRuntimeState
	sessionState: LobbySessionState
	/** Shared team-sync and cooperative blind runtime state */
	teamState = new LobbyTeamState()
	/** Shared ante timer state for the active match */
	anteTimer = new LobbyAnteTimerState()
	/** Tracks disconnected players awaiting reconnection */
	private disconnectedSlots = new LobbyReconnectStore()
	private endGameSnapshots = new LobbyEndGameSnapshotStore()

	// Attrition is the default game mode, FFA is the default lobby type
	constructor(
		host: LobbyClient,
		gameMode: GameMode = 'attrition',
		lobbyType: LobbyType = DEFAULT_LOBBY_TYPE,
		skipInitialSync = false,
	) {
		this.code = allocateLobbyCode()
		registerLobby(this)

		this.runtimeState = new LobbyRuntimeState(gameMode, lobbyType)
		this.sessionState = new LobbySessionState(host.id)
		attachFreshClientToLobby(this, host, { isOwner: true })
		if (!skipInitialSync) {
			sendInitialLobbyJoinedState(this, host)
		}
	}

	get gameMode() {
		return this.runtimeState.gameMode
	}

	set gameMode(gameMode: GameMode) {
		this.runtimeState.gameMode = gameMode
	}

	get lobbyType() {
		return this.runtimeState.lobbyType
	}

	set lobbyType(lobbyType: LobbyType) {
		this.runtimeState.lobbyType = lobbyType
	}

	get options() {
		return this.runtimeState.options
	}

	get isInGame() {
		return this.runtimeState.isInGame
	}

	set isInGame(isInGame: boolean) {
		this.runtimeState.isInGame = isInGame
	}

	clearEndGameSnapshots = () => {
		this.endGameSnapshots.clear()
	}

	getEndGameSnapshot = (playerId: string): EndGameSnapshot | undefined => {
		return this.endGameSnapshots.get(playerId)
	}

	storeEndGameSnapshot = (
		playerId: string,
		snapshot: EndGameSnapshot,
	): EndGameSnapshot => {
		return this.endGameSnapshots.store(playerId, snapshot)
	}

	getDisconnectedSlot = (playerId: string): DisconnectedSlot | undefined =>
		this.disconnectedSlots.get(playerId)

	setDisconnectedSlot = (
		playerId: string,
		slot: DisconnectedSlot,
	): DisconnectedSlot => this.disconnectedSlots.set(playerId, slot)

	deleteDisconnectedSlot = (playerId: string): boolean =>
		this.disconnectedSlots.delete(playerId)

	findDisconnectedSlot = (
		predicate: (slot: DisconnectedSlot) => boolean,
	): DisconnectedSlot | undefined => this.disconnectedSlots.find(predicate)

	getDisconnectedSlots = (): DisconnectedSlot[] =>
		this.disconnectedSlots.getAll()
}

export default Lobby
