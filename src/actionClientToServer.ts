import type { ActionClientFeature } from './actionClientFeature.js'
import type { ActionClientLobby } from './actionClientLobby.js'
import type { ActionClientMatch } from './actionClientMatch.js'

export type {
	ActionAsteroidRequest,
	ActionEatPizzaRequest,
	ActionGetEndGameJokersResponse,
	ActionGetNemesisDeckResponse,
	ActionGetNemesisStatsResponse,
	ActionLetsGoGamblingNemesisRequest,
	ActionMagnetRequest,
	ActionMagnetResponseRequest,
	ActionModdedRequest,
	ActionReceiveEndGameJokersResponse,
	ActionReceiveNemesisDeckResponse,
	ActionReceiveNemesisStatsResponse,
	ActionRemovePhantomRequest,
	ActionSendPhantomRequest,
	ActionSoldJokerRequest,
	ActionSpentLastShopRequest,
	ActionTeamCardSyncRequest,
	ActionTeamHandLevelSyncRequest,
	ActionClientFeature,
} from './actionClientFeature.js'

export type {
	ActionCreateLobby,
	ActionHandyMPExtensionDisable,
	ActionHandyMPExtensionEnable,
	ActionJoinLobby,
	ActionKickPlayer,
	ActionLeaveLobby,
	ActionLobbyInfoRequest,
	ActionLobbyOptionsRequest,
	ActionMakePlayerHost,
	ActionReadyLobby,
	ActionRejoinLobby,
	ActionReturnToLobby,
	ActionSetLobbyType,
	ActionSetTeam,
	ActionSetTeamLock,
	ActionSyncClient,
	ActionUnreadyLobby,
	ActionUsername,
	ActionVersion,
	ActionClientLobby,
} from './actionClientLobby.js'

export type {
	ActionFailRound,
	ActionFailTimer,
	ActionNewRound,
	ActionPauseAnteTimerRequest,
	ActionPlayHand,
	ActionReadyBlind,
	ActionReadySkipBlind,
	ActionSendTeamMoney,
	ActionSetAnte,
	ActionSetFurthestBlind,
	ActionSetLocation,
	ActionSkip,
	ActionStartAnteTimerRequest,
	ActionStartGameRequest,
	ActionStopGameRequest,
	ActionSyncMoney,
	ActionUnreadyBlind,
	ActionUnreadySkipBlind,
	ActionClientMatch,
} from './actionClientMatch.js'

export type ActionClientToServer =
	| ActionClientLobby
	| ActionClientMatch
	| ActionClientFeature
