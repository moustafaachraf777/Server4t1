import type Client from '../Client.js'
import type {
	ActionGetNemesisStatsResponse,
	ActionHandlerArgs,
	ActionReceiveNemesisStatsRequest,
} from '../actions.js'
import { getLobbyPlayer } from '../lobbyRosterState.js'
import { getEnemies } from '../lobbyUtils.js'
import { sendEndgameServerAction } from '../protocol/v2/index.js'

export const requestNemesisStatsActionHandler = (
	{ targetPlayerId }: ActionHandlerArgs<ActionGetNemesisStatsResponse>,
	client: Client,
) => {
	const lobby = client.lobby
	if (!lobby) return

	if (targetPlayerId) {
		const target = getLobbyPlayer(lobby, targetPlayerId)
		if (target) {
			sendEndgameServerAction(target, { action: 'endGameStatsRequested' })
		}
		return
	}

	const [, enemies] = getEnemies(client)
	for (const enemy of enemies) {
		sendEndgameServerAction(enemy, { action: 'endGameStatsRequested' })
	}
}

export const receiveNemesisStatsActionHandler = (
	stats: ActionHandlerArgs<ActionReceiveNemesisStatsRequest>,
	client: Client,
) => {
	const [, enemies] = getEnemies(client)

	for (const enemy of enemies) {
		sendEndgameServerAction(enemy, {
			action: 'nemesisEndGameStats',
			...stats,
		})
	}
}
