import type {
	ActionEndPvP,
	ActionEnemyInfo,
	ActionEnemyLocation,
	ActionPauseAnteTimer,
	ActionPlayerInfo,
	ActionSpeedrun,
	ActionStartAnteTimer,
	ActionStartBlind,
	ActionStartGame,
	ActionStopGame,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerActionOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const MATCH_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	[
		protocolServerActionOwnership('startGame', 'match'),
		protocolServerActionOwnership('startBlind', 'match'),
		protocolServerActionOwnership('stopGame', 'match'),
		protocolServerActionOwnership('endPvP', 'match'),
		protocolServerActionOwnership('enemyInfo', 'match'),
		protocolServerActionOwnership('playerInfo', 'match'),
		protocolServerActionOwnership('enemyLocation', 'match'),
		protocolServerActionOwnership('speedrun', 'match'),
		protocolServerActionOwnership('startAnteTimer', 'match'),
		protocolServerActionOwnership('pauseAnteTimer', 'match'),
	]

export type MatchProtocolServerAction =
	| ActionStartGame
	| ActionStartBlind
	| ActionStopGame
	| ActionEndPvP
	| ActionEnemyInfo
	| ActionPlayerInfo
	| ActionEnemyLocation
	| ActionSpeedrun
	| ActionStartAnteTimer
	| ActionPauseAnteTimer

export const sendMatchServerAction: (
	client: ProtocolV2CapableClient,
	action: MatchProtocolServerAction,
) => void = sendProtocolServerAction
