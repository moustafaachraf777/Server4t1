import type {
	ActionMoneyUpdate,
	ActionTeamSkipBlind,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerActionOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const TEAM_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	[
		protocolServerActionOwnership('moneyUpdate', 'team'),
		protocolServerActionOwnership('teamSkipBlind', 'team'),
	]

export type TeamProtocolServerAction = ActionMoneyUpdate | ActionTeamSkipBlind

export const sendTeamServerAction: (
	client: ProtocolV2CapableClient,
	action: TeamProtocolServerAction,
) => void = sendProtocolServerAction
