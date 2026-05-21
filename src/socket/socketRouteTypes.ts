import type Client from '../Client.js'
import type { ActionUtility } from '../actions.js'

type IncomingAction = ActionUtility
export type IncomingActionName = IncomingAction['action']
export type ClientRoute = (client: Client) => void
