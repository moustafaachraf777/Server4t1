import { randomBytes } from 'node:crypto'
import { v4 as uuidv4 } from 'uuid'
import { InsaneInt } from './InsaneInt.js'
import type { LifeLossReason } from './actionServerMatch.js'
import type Lobby from './Lobby.js'
import type { BlindKind, BlindRow } from './actions.js'
import { loseClientLife, setClientLocation } from './clientState.js'
import type {
	ClientAddress,
	SendFn,
	SendProtocolV2Fn,
	ServerClientState,
} from './clientStateModel.js'
import { DEFAULT_HANDS_PER_ROUND } from './constants.js'

class Client implements ServerClientState {
	// Connection and reconnect state
	id: string
	address: ClientAddress
	sendAction: SendFn
	sendProtocolV2: SendProtocolV2Fn
	reconnectToken: string
	isCached = true

	// Lobby presence state
	username = 'Guest'
	blindCol = 1
	nemesisPlayerId: string | null = null
	modHash = 'NULL'
	lobby: Lobby | null = null
	isReadyLobby = false
	team: number | null = null
	isTeamLocked = false
	isOwner = false

	// Match and blind-readiness state
	isReady = false
	firstReady = false
	coopBlindActive = false
	skipReadyBlindRow: 'Small' | 'Big' | null = null
	readyBlindRow: BlindRow | null = null
	readyBlindKind: BlindKind | null = null
	readyBlindHandsLeft: number | null = null
	activeBlindStarted = false
	lives = 0
	score = new InsaneInt(0, 0, 0)
	handsLeft = DEFAULT_HANDS_PER_ROUND
	ante = 1
	skips = 0
	furthestBlind = 0
	money = 0
	livesBlocker = false
	location = 'loc_selecting'
	isInMatch = false

	constructor(
		address: ClientAddress,
		send: SendFn,
		sendProtocolV2: SendProtocolV2Fn,
	) {
		this.id = uuidv4()
		this.address = address
		this.sendAction = send
		this.sendProtocolV2 = sendProtocolV2
		this.reconnectToken = randomBytes(16).toString('hex')
	}

	setLocation = (location: string) => {
		setClientLocation(this, location)
	}

	setLobby = (lobby: Lobby | null) => {
		this.lobby = lobby
	}

	loseLife = (reason?: LifeLossReason) => {
		loseClientLife(this, reason)
	}
}

export default Client
