import type { ActionServerToClient } from '../../actions.js'
import {
	isUtilityServerAction,
	sendProtocolV2EnvelopeOrUtilityAction,
} from './serverEnvelope.js'
export {
	type EndgameProtocolServerAction,
	sendEndgameServerAction,
} from './serverSend/endgame.js'
export {
	type FeatureProtocolServerAction,
	sendFeatureServerAction,
} from './serverSend/feature.js'
export {
	type LobbyProtocolServerAction,
	sendLobbyServerAction,
} from './serverSend/lobby.js'
export {
	type MatchProtocolServerAction,
	sendMatchServerAction,
} from './serverSend/match.js'
import { ENDGAME_PROTOCOL_SERVER_ACTION_OWNERSHIP } from './serverSend/endgame.js'
import { FEATURE_PROTOCOL_SERVER_ACTION_OWNERSHIP } from './serverSend/feature.js'
import { LOBBY_PROTOCOL_SERVER_ACTION_OWNERSHIP } from './serverSend/lobby.js'
import { MATCH_PROTOCOL_SERVER_ACTION_OWNERSHIP } from './serverSend/match.js'
import {
	type ProtocolServerActionOwnershipEntry,
	type ProtocolV2CapableClient,
	assertProtocolServerActionCoverage,
	buildProtocolServerActionFamilyLookup,
} from './serverSend/shared.js'
export {
	sendSystemConnected,
	sendSystemError,
	sendSystemRequestVersion,
	type SystemProtocolServerAction,
} from './serverSend/system.js'
import { SYSTEM_PROTOCOL_SERVER_ACTION_OWNERSHIP } from './serverSend/system.js'
export {
	type SyncProtocolServerAction,
	sendSyncServerAction,
} from './serverSend/sync.js'
import { SYNC_PROTOCOL_SERVER_ACTION_OWNERSHIP } from './serverSend/sync.js'
export {
	type TeamProtocolServerAction,
	sendTeamServerAction,
} from './serverSend/team.js'
import { TEAM_PROTOCOL_SERVER_ACTION_OWNERSHIP } from './serverSend/team.js'
export {
	type LegacyOnlyServerAction,
	sendUtilityServerAction,
} from './serverSend/utility.js'
import {
	type LegacyOnlyServerAction,
	sendUtilityServerAction,
} from './serverSend/utility.js'

const PROTOCOL_V2_SERVER_ACTION_FAMILY_GROUPS: readonly (readonly ProtocolServerActionOwnershipEntry[])[] =
	[
		SYSTEM_PROTOCOL_SERVER_ACTION_OWNERSHIP,
		LOBBY_PROTOCOL_SERVER_ACTION_OWNERSHIP,
		MATCH_PROTOCOL_SERVER_ACTION_OWNERSHIP,
		TEAM_PROTOCOL_SERVER_ACTION_OWNERSHIP,
		SYNC_PROTOCOL_SERVER_ACTION_OWNERSHIP,
		ENDGAME_PROTOCOL_SERVER_ACTION_OWNERSHIP,
		FEATURE_PROTOCOL_SERVER_ACTION_OWNERSHIP,
	] as const

export const PROTOCOL_V2_SERVER_ACTION_FAMILY_ENTRIES =
	assertProtocolServerActionCoverage(
		PROTOCOL_V2_SERVER_ACTION_FAMILY_GROUPS.flat(),
	) as readonly ProtocolServerActionOwnershipEntry[]

export const PROTOCOL_V2_SERVER_ACTION_FAMILY_BY_ACTION =
	buildProtocolServerActionFamilyLookup(
		PROTOCOL_V2_SERVER_ACTION_FAMILY_ENTRIES,
	)

export const findProtocolV2ServerActionFamily = (action: string) => {
	if (isUtilityServerAction(action)) {
		return null
	}

	return (
		PROTOCOL_V2_SERVER_ACTION_FAMILY_BY_ACTION[
			action as keyof typeof PROTOCOL_V2_SERVER_ACTION_FAMILY_BY_ACTION
		] ?? null
	)
}

export const sendServerAction = (
	client: ProtocolV2CapableClient,
	action: ActionServerToClient | LegacyOnlyServerAction,
) => {
	if (isUtilityServerAction(action.action)) {
		sendUtilityServerAction(client, action as LegacyOnlyServerAction)
		return
	}

	sendProtocolV2EnvelopeOrUtilityAction(client, action as ActionServerToClient)
}
