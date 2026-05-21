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
	protocolServerFamilyOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const MATCH_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	protocolServerFamilyOwnership('match', [
		'startGame',
		'startBlind',
		'stopGame',
		'endPvP',
		'enemyInfo',
		'playerInfo',
		'enemyLocation',
		'speedrun',
		'startAnteTimer',
		'pauseAnteTimer',
	])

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
