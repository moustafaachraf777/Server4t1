import assert from 'node:assert/strict'
import test from 'node:test'
import { handleIncomingSocketMessage } from '../src/socket/socketDispatch.js'
import {
	assertEnvelopeCountByAction,
	assertNoSent,
	assertOnlyLegacyActions,
	assertSystemError,
	createRecordedClient,
} from './helpers.js'

const withMutedConsoleError = (action: () => void) => {
	const originalConsoleError = console.error
	console.error = () => undefined
	try {
		action()
	} finally {
		console.error = originalConsoleError
	}
}

const dispatchSocketJson = (
	message: Record<string, unknown>,
	client: Parameters<typeof handleIncomingSocketMessage>[1],
) => {
	handleIncomingSocketMessage(JSON.stringify(message), client)
}

const lobbyCreateEnvelope = (
	schemaId = 'lobby.intent.v2',
	payload: Record<string, unknown> = {
		gameMode: 'attrition',
		lobbyType: 'teams',
	},
) => ({
	version: 2,
	family: 'lobby',
	action: 'create',
	schemaId,
	payload,
})

test('handleIncomingSocketMessage reports invalid JSON without throwing', () => {
	const client = createRecordedClient()

	withMutedConsoleError(() => handleIncomingSocketMessage('not-json', client))

	assertSystemError(client, /failed to parse message/i)
})

test('handleIncomingSocketMessage rejects unsupported legacy gameplay actions', () => {
	const client = createRecordedClient()

	dispatchSocketJson({ action: 'startGame' }, client)

	assertSystemError(client, /only protocol_v2 envelopes/i)
})

test('handleIncomingSocketMessage rejects non-object JSON without handler exceptions', () => {
	const client = createRecordedClient()
	let consoleErrorCount = 0
	const originalConsoleError = console.error
	console.error = () => {
		consoleErrorCount += 1
	}
	try {
		handleIncomingSocketMessage('null', client)
		handleIncomingSocketMessage('[1,2,3]', client)
	} finally {
		console.error = originalConsoleError
	}

	assert.equal(consoleErrorCount, 0)
	assertEnvelopeCountByAction(client, 'error', 2)
	assertSystemError(client, /only protocol_v2 envelopes/i)
})

test('handleIncomingSocketMessage keeps legacy keepAlive utility action working', () => {
	const client = createRecordedClient()

	dispatchSocketJson({ action: 'keepAlive' }, client)

	assertOnlyLegacyActions(client, [{ action: 'keepAliveAck' }])
})

test('handleIncomingSocketMessage ignores legacy keepAliveAck utility action', () => {
	const client = createRecordedClient()

	dispatchSocketJson({ action: 'keepAliveAck' }, client)

	assertNoSent(client)
})

test('handleIncomingSocketMessage reports malformed protocol v2 envelopes before dispatch', () => {
	const client = createRecordedClient()

	dispatchSocketJson(lobbyCreateEnvelope('wrong-schema', {}), client)

	assertSystemError(client, /invalid protocol_v2 message/i)
})

test('handleIncomingSocketMessage dispatches valid protocol v2 payloads through server routes', () => {
	const client = createRecordedClient()

	dispatchSocketJson(lobbyCreateEnvelope(), client)

	assert.ok(client.lobby)
	assertEnvelopeCountByAction(client, 'joined', 1)
})

test('handleIncomingSocketMessage catches handler exceptions and reports failure', () => {
	const client = createRecordedClient()
	client.setLobby = () => {
		throw new Error('attach failed')
	}

	withMutedConsoleError(() =>
		dispatchSocketJson(lobbyCreateEnvelope(), client),
	)

	assertSystemError(client, /failed to handle message/i)
})
