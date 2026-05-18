import type Client from './Client.js'
import type {
	ActionHandlerArgs,
	ActionModded,
	ActionModdedRequest,
} from './actions.js'
import { getHeadToHeadLobbyState } from './headToHeadState.js'
import { broadcastLobbyAction } from './lobbyBroadcasts.js'
import { sendFeatureServerAction } from './protocol/v2/index.js'

export const moddedAction = (
	args: ActionHandlerArgs<ActionModdedRequest>,
	client: Client,
) => {
	const headToHead = getHeadToHeadLobbyState(client)
	if (!headToHead) return
	const { lobby, opponent } = headToHead

	const target = typeof args.target === 'string' ? args.target : undefined
	const { target: _ignoredTarget, ...rest } = args
	const message = {
		action: 'moddedAction' as const,
		fromPlayerId: client.id,
		...rest,
	} as ActionModded
	const relayTarget = target ?? 'nemesis'

	if (relayTarget === 'all') {
		broadcastLobbyAction(lobby, message)
	} else {
		sendFeatureServerAction(opponent, message)
	}
}
