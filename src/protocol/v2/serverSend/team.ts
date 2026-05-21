import type {
	ActionMoneyUpdate,
	ActionTeamSkipBlind,
} from '../../../actions.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	protocolServerFamilyOwnership,
	sendProtocolServerAction,
} from './shared.js'

export const TEAM_PROTOCOL_SERVER_ACTION_OWNERSHIP: readonly ProtocolServerActionOwnershipEntry[] =
	protocolServerFamilyOwnership('team', ['moneyUpdate', 'teamSkipBlind'])

export type TeamProtocolServerAction = ActionMoneyUpdate | ActionTeamSkipBlind

export const sendTeamServerAction: (
	client: ProtocolV2CapableClient,
	action: TeamProtocolServerAction,
) => void = sendProtocolServerAction
