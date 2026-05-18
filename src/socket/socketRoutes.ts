import type Client from '../Client.js'
import { actionHandlers } from '../actionHandlers.js'
import type {
	ClientRoute,
	IncomingActionName,
} from './socketRouteTypes.js'

const clientActionRoutes: Partial<Record<IncomingActionName, ClientRoute>> = {
	keepAlive: (client) => actionHandlers.keepAlive(client),
	keepAliveAck: () => {},
}

export const dispatchIncomingAction = (
	action: IncomingActionName,
	client: Client,
) => {
	const clientActionRoute = clientActionRoutes[action]
	if (clientActionRoute) {
		clientActionRoute(client)
		return true
	}

	return false
}
