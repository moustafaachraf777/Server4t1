export type ActionStopGame = { action: 'stopGame' }
export type ActionStartGame = {
	action: 'startGame'
	deck: string
	stake?: number
	seed?: string
}
export type ActionStartBlind = { action: 'startBlind' }
export type ActionTeamSkipBlind = {
	action: 'teamSkipBlind'
	blindRow: 'Small' | 'Big'
}
export type ActionWinGame = { action: 'winGame' }
export type ActionLoseGame = { action: 'loseGame' }
export type ActionPlayerInfo = { action: 'playerInfo'; lives: number }
export type ActionEnemyInfo = {
	action: 'enemyInfo'
	playerId: string
	username: string
	score: string
	handsLeft: number
	skips: number
	lives: number
	team?: number
	teamLives?: number
}
export type ActionEndPvP = { action: 'endPvP'; lost: boolean }
export type ActionEnemyLocation = {
	action: 'enemyLocation'
	playerId: string
	username: string
	location: string
}
export type ActionSpeedrun = { action: 'speedrun' }
export type ActionStartAnteTimer = { action: 'startAnteTimer'; time?: number }
export type ActionPauseAnteTimer = { action: 'pauseAnteTimer'; time?: number }
export type ActionMoneyUpdate = {
	action: 'moneyUpdate'
	money: number
	delta?: number
	sourcePlayerId?: string
}

export type ActionServerMatch =
	| ActionStopGame
	| ActionStartGame
	| ActionStartBlind
	| ActionTeamSkipBlind
	| ActionWinGame
	| ActionLoseGame
	| ActionPlayerInfo
	| ActionEnemyInfo
	| ActionEndPvP
	| ActionEnemyLocation
	| ActionSpeedrun
	| ActionStartAnteTimer
	| ActionPauseAnteTimer
	| ActionMoneyUpdate
