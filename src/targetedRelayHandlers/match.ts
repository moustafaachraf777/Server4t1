import type Client from '../Client.js'
import type {
	ActionPauseAnteTimer,
	ActionStartAnteTimer,
} from '../actionServerMatch.js'
import {
	getLobbyAnteTimerStartTime,
	normalizeLobbyAnteValue,
	setLobbyAnteTimerPaused,
	setLobbyAnteTimerRunning,
} from '../lobbyAnteTimer.js'
import { broadcastLobbyMatchAction } from '../lobbyBroadcasts.js'
import { isHeadToHeadLobbyType } from '../lobbyTypes.js'
import { getEnemies } from '../lobbyUtils.js'
import { expireLobbyAnteTimer } from '../roundFailureHandlers.js'

type AnteTimerMatchAction = ActionStartAnteTimer | ActionPauseAnteTimer

const sendAnteTimerAction = (
	lobby: NonNullable<Client['lobby']>,
	action: AnteTimerMatchAction,
) => {
	broadcastLobbyMatchAction(lobby, action)
}

const scheduleAnteTimerExpiry = (lobby: NonNullable<Client['lobby']>) => {
	lobby.anteTimer.scheduleExpiryTimer((generation) => {
		expireLobbyAnteTimer(lobby, generation)
	})
}

const isClientReadyForAnteTimer = (client: Client) => {
	return !!(
		client.lobby &&
		client.lobby.options.timer === true &&
		client.isInMatch &&
		client.isReady &&
		client.readyBlindKind === 'pvp' &&
		client.readyBlindRow
	)
}

const setGroupAnteTimerController = (client: Client) => {
	const lobby = client.lobby
	if (!lobby) {
		return false
	}

	const clientAnte = normalizeLobbyAnteValue(client.ante)
	if (clientAnte === null) {
		return false
	}

	lobby.anteTimer.controllerId = client.id
	lobby.anteTimer.controllerAnte = clientAnte
	return true
}

const isCurrentGroupAnteTimerController = (client: Client) => {
	const lobby = client.lobby
	if (!lobby || lobby.anteTimer.controllerId !== client.id) {
		return false
	}

	const clientAnte = normalizeLobbyAnteValue(client.ante)
	return (
		clientAnte !== null &&
		lobby.anteTimer.controllerAnte === clientAnte
	)
}

const canClientStartGroupAnteTimer = (client: Client) => {
	if (!isClientReadyForAnteTimer(client)) {
		return false
	}

	const lobby = client.lobby
	if (lobby?.anteTimer.controllerId) {
		return isCurrentGroupAnteTimerController(client)
	}

	return setGroupAnteTimerController(client)
}

const canClientPauseGroupAnteTimer = (client: Client) => {
	const lobby = client.lobby
	if (!lobby) {
		return false
	}

	if (!lobby.anteTimer.controllerId) {
		return isClientReadyForAnteTimer(client)
			? setGroupAnteTimerController(client)
			: false
	}

	return isCurrentGroupAnteTimerController(client)
}

export const startAnteTimerAction = (client: Client) => {
	const [lobby] = getEnemies(client)
	if (!lobby || lobby.options.timer !== true) return

	if (
		!isHeadToHeadLobbyType(lobby.lobbyType) &&
		!canClientStartGroupAnteTimer(client)
	) {
		return
	}

	if (
		isHeadToHeadLobbyType(lobby.lobbyType) &&
		!isClientReadyForAnteTimer(client)
	) {
		return
	}

	const initialSharedTime = lobby.anteTimer.lockedForAnte
		? undefined
		: getLobbyAnteTimerStartTime(lobby, client)
	const normalizedTime = setLobbyAnteTimerRunning(lobby, initialSharedTime)

	sendAnteTimerAction(lobby, {
		action: 'startAnteTimer',
		time: normalizedTime,
	})
	scheduleAnteTimerExpiry(lobby)
}

export const pauseAnteTimerAction = (client: Client) => {
	const [lobby] = getEnemies(client)
	if (!lobby || lobby.options.timer !== true) return

	if (
		!isHeadToHeadLobbyType(lobby.lobbyType) &&
		!canClientPauseGroupAnteTimer(client)
	) {
		return
	}

	if (
		isHeadToHeadLobbyType(lobby.lobbyType) &&
		!isClientReadyForAnteTimer(client)
	) {
		return
	}

	const normalizedTime = setLobbyAnteTimerPaused(lobby)

	sendAnteTimerAction(lobby, {
		action: 'pauseAnteTimer',
		time: normalizedTime,
	})
}
