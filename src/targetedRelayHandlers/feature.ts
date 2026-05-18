import type Client from '../Client.js'
import type { ActionHandlerArgs, ActionMagnetResponse } from '../actions.js'
import { getEnemies } from '../lobbyUtils.js'
import { sendFeatureServerAction } from '../protocol/v2/index.js'

export const magnetAction = (client: Client) => {
	const [, enemies] = getEnemies(client)

	if (enemies[0]) {
		sendFeatureServerAction(enemies[0], { action: 'magnet' })
	}
}

export const magnetResponseAction = (
	{ key }: ActionHandlerArgs<ActionMagnetResponse>,
	client: Client,
) => {
	const [, enemies] = getEnemies(client)

	for (const enemy of enemies) {
		sendFeatureServerAction(enemy, { action: 'magnetResponse', key })
	}
}
