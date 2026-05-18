import type Client from './Client.js'
import type { ActionClientToServer } from './actionClientToServer.js'
import type { ActionUtility } from './actionUtility.js'

type HandledActions = ActionClientToServer | ActionUtility

export type ActionHandlerArgs<T extends HandledActions> = Omit<T, 'action'>

export type ActionHandlers = {
	[K in HandledActions['action']]: keyof ActionHandlerArgs<
		Extract<HandledActions, { action: K }>
	> extends never
		? (client: Client) => void
		: (
				action: ActionHandlerArgs<Extract<HandledActions, { action: K }>>,
				client: Client,
		  ) => void
}
