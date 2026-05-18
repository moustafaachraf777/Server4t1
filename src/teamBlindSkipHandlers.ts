import type Client from './Client.js'
import type {
	ActionHandlerArgs,
	ActionReadySkipBlind,
} from './actions.js'
import { clearPendingBlindReadyState } from './blindRules.js'
import { getLobbyActiveTeamPlayers } from './lobbyPlayerState/queries.js'
import { sendTeamServerAction } from './protocol/v2/index.js'

export const readySkipBlindAction = (
	{ blindRow }: ActionHandlerArgs<ActionReadySkipBlind>,
	client: Client,
) => {
	const lobby = client.lobby
	if (!lobby || lobby.lobbyType !== 'teams') return
	if (!client.isInMatch) return
	if (blindRow !== 'Small' && blindRow !== 'Big') return

	clearPendingBlindReadyState(client)
	client.skipReadyBlindRow = blindRow

	const teamId = client.team ?? 1
	const teammates = getLobbyActiveTeamPlayers(lobby, teamId)
	if (teammates.length === 0) return

	const allReadyToSkip = teammates.every(
		(player) => player.skipReadyBlindRow === blindRow,
	)
	if (!allReadyToSkip) return

	for (const player of teammates) {
		clearPendingBlindReadyState(player)
	}

	for (const player of teammates) {
		sendTeamServerAction(player, { action: 'teamSkipBlind', blindRow })
	}
}

export const unreadySkipBlindAction = (client: Client) => {
	if (client.lobby?.isInGame && !client.isInMatch) {
		return
	}
	client.skipReadyBlindRow = null
}
