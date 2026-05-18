import type {
	ClientIdentityState,
	ClientLobbyPresenceState,
	ClientMatchPresenceState,
	ClientProtocolSender,
	ClientReconnectState,
} from './clientStateModel.js'

export interface LobbyClient
	extends ClientIdentityState,
		Pick<ClientReconnectState, 'reconnectToken' | 'isCached'>,
		ClientProtocolSender,
		ClientLobbyPresenceState,
		ClientMatchPresenceState {}
