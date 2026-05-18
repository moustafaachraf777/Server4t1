import { disconnectFromLobbyAction } from '../actionHandlers.js'
import {
	sendSystemConnected,
	sendSystemRequestVersion,
} from '../protocol/v2/index.js'
import { createSocketConnectionHandler } from './socketConnection.js'
import { handleIncomingSocketMessage } from './socketDispatch.js'

export const handleGameplaySocketConnection = createSocketConnectionHandler({
	onConnected: (client) => {
		sendSystemConnected(client)
		sendSystemRequestVersion(client)
	},
	onDisconnected: (client) => {
		disconnectFromLobbyAction(client)
	},
	onMessage: handleIncomingSocketMessage,
})
