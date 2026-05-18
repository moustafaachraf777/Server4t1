import type { ActionHandlers } from './actions.js'
import { featureEndGameActionHandlers } from './featureEndGameActionRegistry.js'
import { featureRelayActionHandlers } from './featureRelayActionRegistry.js'
import {
	disconnectFromLobbyAction,
	lobbyActionHandlers,
} from './lobbyActionRegistry.js'
import { matchActionHandlers } from './matchActionRegistry.js'

export const actionHandlers = {
	...lobbyActionHandlers,
	...matchActionHandlers,
	...featureRelayActionHandlers,
	...featureEndGameActionHandlers,
} satisfies Partial<ActionHandlers>

/** Server-internal handler for connection drops (not a client action) */
export { disconnectFromLobbyAction }
