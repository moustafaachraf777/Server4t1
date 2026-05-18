import type { GameMode } from './actions.js'

type GameModeData = {
	startingLives: number
}

const GameModes: { [key in GameMode]: GameModeData } = {
	attrition: {
		startingLives: 4,
	},
	showdown: {
		startingLives: 2,
	},
	survival: {
		startingLives: 1,
	},
}

export default GameModes
