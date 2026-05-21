import assert from 'node:assert/strict'
import type { ActionServerToClient, LobbyType } from '../src/actions.js'
import Client from '../src/Client.js'
import GameModes from '../src/GameMode.js'
import Lobby from '../src/Lobby.js'
import { attachFreshClientToLobby } from '../src/lobbyClientAttachment.js'
import {
	deleteLobbyDisconnectedSlot,
	getLobbyDisconnectedSlot,
} from '../src/lobbyReconnectState.js'
import type { ProtocolV2Envelope } from '../src/protocol/v2/messages/index.js'
import {
	findProtocolV2DescriptorForAction,
	type ProtocolV2RouteDescriptor,
} from '../src/protocol/v2/routeDescriptors.js'
import { dispatchIncomingProtocolV2Envelope } from '../src/protocol/v2/serverRoutes.js'

export type RecordedClient = Client & {
	sentActions: ActionServerToClient[]
	sentEnvelopes: ProtocolV2Envelope[]
}

export const createRecordedClient = (): RecordedClient => {
	const sentActions: ActionServerToClient[] = []
	const sentEnvelopes: ProtocolV2Envelope[] = []
	const client = new Client(
		{},
		(action) => sentActions.push(action),
		(envelope) => sentEnvelopes.push(envelope),
	) as RecordedClient
	client.sentActions = sentActions
	client.sentEnvelopes = sentEnvelopes
	return client
}

export const createLobbyMatch = (
	lobbyType: LobbyType = 'teams',
	isInGame = true,
) => {
	const sender = createRecordedClient()
	const target = createRecordedClient()
	const outsider = createRecordedClient()
	const lobby = new Lobby(sender, 'attrition', lobbyType, true)
	attachFreshClientToLobby(lobby, target)
	attachFreshClientToLobby(lobby, outsider)

	lobby.isInGame = isInGame
	const startingLives = GameModes.attrition.startingLives
	for (const player of [sender, target, outsider]) {
		player.isInMatch = true
		player.activeBlindStarted = true
		player.lives = startingLives
	}
	sender.team = 1
	target.team = 1
	outsider.team = 2

	return { lobby, sender, target, outsider }
}

export const setTeamLivesForTest = (
	lobby: Lobby,
	teamId: number,
	lives: number,
) => {
	lobby.teamState.setLives(teamId, lives)
	for (const player of lobby.roster.getPlayerMap().values()) {
		if ((player.team ?? 1) === teamId) {
			player.lives = lives
		}
	}
}

export const clearReservedReconnectSlot = (
	lobby: Lobby,
	playerId: string,
) => {
	const slot = getLobbyDisconnectedSlot(lobby, playerId)
	if (slot) {
		clearTimeout(slot.timer)
		deleteLobbyDisconnectedSlot(lobby, playerId)
	}
}

export const withMutedConsoleLog = <T>(action: () => T): T => {
	const originalLog = console.log
	console.log = () => undefined
	try {
		return action()
	} finally {
		console.log = originalLog
	}
}

export const withMutedConsoleWarn = <T>(action: () => T): T => {
	const originalWarn = console.warn
	console.warn = () => undefined
	try {
		return action()
	} finally {
		console.warn = originalWarn
	}
}

export const withTemporaryEnv = <T>(
	key: string,
	value: string | undefined,
	action: () => T,
): T => {
	const previousValue = process.env[key]
	if (value === undefined) {
		delete process.env[key]
	} else {
		process.env[key] = value
	}

	try {
		return action()
	} finally {
		if (previousValue === undefined) {
			delete process.env[key]
		} else {
			process.env[key] = previousValue
		}
	}
}

export const getEnvelopesByAction = (
	client: RecordedClient,
	action: string,
) => client.sentEnvelopes.filter((envelope) => envelope.action === action)

export const getSinglePayloadByAction = (
	client: RecordedClient,
	action: string,
): Record<string, unknown> => {
	const envelopes = getEnvelopesByAction(client, action)
	assert.equal(envelopes.length, 1)
	return envelopes[0].payload
}

export const getLatestPayloadByAction = (
	client: RecordedClient,
	action: string,
): Record<string, unknown> => {
	const envelope = getEnvelopesByAction(client, action).at(-1)
	assert.ok(envelope)
	return envelope.payload
}

const getPayloadByActionAt = (
	client: RecordedClient,
	action: string,
	index: number,
): Record<string, unknown> => {
	const envelope = getEnvelopesByAction(client, action)[index]
	assert.ok(envelope)
	return envelope.payload
}

export const assertSinglePayloadEquals = (
	client: RecordedClient,
	action: string,
	expectedPayload: Record<string, unknown>,
) => {
	assert.deepEqual(getSinglePayloadByAction(client, action), expectedPayload)
}

export const assertLatestPayloadEquals = (
	client: RecordedClient,
	action: string,
	expectedPayload: Record<string, unknown>,
) => {
	assert.deepEqual(getLatestPayloadByAction(client, action), expectedPayload)
}

export const assertPayloadAtEquals = (
	client: RecordedClient,
	action: string,
	index: number,
	expectedPayload: Record<string, unknown>,
) => {
	assert.deepEqual(getPayloadByActionAt(client, action, index), expectedPayload)
}

const assertPayloadIncludes = (
	payload: Record<string, unknown>,
	expectedSubset: Record<string, unknown>,
) => {
	for (const [key, expectedValue] of Object.entries(expectedSubset)) {
		assert.deepEqual(payload[key], expectedValue)
	}
}

export const assertSinglePayloadIncludes = (
	client: RecordedClient,
	action: string,
	expectedSubset: Record<string, unknown>,
): Record<string, unknown> => {
	const payload = getSinglePayloadByAction(client, action)
	assertPayloadIncludes(payload, expectedSubset)
	return payload
}

export const assertLatestPayloadIncludes = (
	client: RecordedClient,
	action: string,
	expectedSubset: Record<string, unknown>,
): Record<string, unknown> => {
	const payload = getLatestPayloadByAction(client, action)
	assertPayloadIncludes(payload, expectedSubset)
	return payload
}

export const getLatestSnapshotPlayerPayload = (
	client: RecordedClient,
	playerId: string,
): Record<string, unknown> => {
	const snapshot = getLatestPayloadByAction(client, 'snapshot')
	assert.ok(Array.isArray(snapshot.players))
	const player = snapshot.players.find(
		(entry): entry is Record<string, unknown> =>
			typeof entry === 'object' && entry !== null && entry.id === playerId,
	)
	assert.ok(player)
	return player
}

export const assertEnvelopeCountByAction = (
	client: RecordedClient,
	action: string,
	expectedCount: number,
) => {
	assert.equal(getEnvelopesByAction(client, action).length, expectedCount)
}

export const assertHasEnvelopeByAction = (
	client: RecordedClient,
	action: string,
) => {
	assert.ok(getEnvelopesByAction(client, action).length >= 1)
}

export const assertNoEnvelopeByAction = (
	client: RecordedClient,
	action: string,
) => assertEnvelopeCountByAction(client, action, 0)

export const assertNoSentEnvelopes = (...clients: RecordedClient[]) => {
	for (const client of clients) {
		assert.deepEqual(client.sentEnvelopes, [])
	}
}

export const assertNoSent = (...clients: RecordedClient[]) => {
	for (const client of clients) {
		assert.deepEqual(client.sentActions, [])
		assert.deepEqual(client.sentEnvelopes, [])
	}
}

export const getOnlySentProtocolEnvelope = (
	client: RecordedClient,
): ProtocolV2Envelope => {
	assert.deepEqual(client.sentActions, [])
	assert.equal(client.sentEnvelopes.length, 1)
	return client.sentEnvelopes[0]
}

export const assertOnlyLegacyActions = (
	client: RecordedClient,
	expectedActions: ActionServerToClient[],
) => {
	assert.deepEqual(client.sentActions, expectedActions)
	assertNoSentEnvelopes(client)
}

export const clearSent = (...clients: RecordedClient[]) => {
	for (const client of clients) {
		client.sentActions.length = 0
		client.sentEnvelopes.length = 0
	}
}

export const assertSystemError = (
	client: RecordedClient,
	pattern: RegExp,
) => {
	const errorPayloads = getEnvelopesByAction(client, 'error').map(
		(envelope) => envelope.payload,
	)
	assert.ok(
		errorPayloads.some((payload) => pattern.test(String(payload.message))),
		`Expected a system error matching ${pattern}; saw ${JSON.stringify(
			errorPayloads,
		)}`,
	)
}

const getClientRouteDescriptor = (
	actionName: string,
): ProtocolV2RouteDescriptor => {
	const descriptor = findProtocolV2DescriptorForAction(
		actionName as never,
		'client_to_server',
	)
	assert.ok(descriptor)
	return {
		actionName: actionName as never,
		...descriptor,
	}
}

export const dispatchClientProtocolAction = (
	actionName: string,
	payload: unknown,
	client: Client,
) => {
	const descriptor = getClientRouteDescriptor(actionName)
	return dispatchIncomingProtocolV2Envelope(
		{
			version: 2,
			family: descriptor.family,
			action: descriptor.action,
			schemaId: descriptor.schemaId,
			payload: payload as Record<string, unknown>,
		},
		descriptor,
		client,
	)
}

export const assertClientProtocolActionHandled = (
	actionName: string,
	payload: unknown,
	client: Client,
) => {
	assert.equal(dispatchClientProtocolAction(actionName, payload, client), true)
}

export const assertClientProtocolPayloadRejected = (
	actionName: string,
	payload: unknown,
	client: RecordedClient,
	pattern = /invalid protocol_v2 payload/i,
) => {
	assertClientProtocolActionHandled(actionName, payload, client)
	assertSystemError(client, pattern)
}
