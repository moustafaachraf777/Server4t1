import assert from 'node:assert/strict'
import test from 'node:test'
import {
	handyMPExtensionDisableAction,
	handyMPExtensionEnableAction,
	syncClientAction,
	versionAction,
} from '../src/actionMetaHandlers.js'
import { rejoinLobbyAction } from '../src/lobbyEntryHandlers.js'
import { setLobbyDisconnectedSlot } from '../src/lobbyReconnectState.js'
import { removeLobbyPlayer } from '../src/lobbyRosterState.js'
import {
	keepAliveAction,
	lobbyInfoAction,
	readyLobbyAction,
	unreadyLobbyAction,
	usernameAction,
} from '../src/lobbySessionHandlers.js'
import { buildSavedGameState } from '../src/lobbyReconnect/savedState.js'
import {
	assertNoEnvelopeByAction,
	assertNoSent,
	assertNoSentEnvelopes,
	assertOnlyLegacyActions,
	assertLatestPayloadEquals,
	assertSinglePayloadEquals,
	assertSinglePayloadIncludes,
	assertSystemError,
	clearSent,
	createLobbyMatch,
	createRecordedClient,
	getLatestPayloadByAction,
	getLatestSnapshotPlayerPayload,
} from './helpers.js'

test('lobbyInfoAction broadcasts per-client lobby snapshots and Handy extension state', () => {
	const { sender, target, outsider } = createLobbyMatch('teams', false)
	sender.username = 'Host'
	target.username = 'Guest'
	outsider.username = 'Third'
	clearSent(sender, target, outsider)

	lobbyInfoAction(target)

	const senderSnapshot = getLatestPayloadByAction(sender, 'snapshot')
	const targetSnapshot = getLatestPayloadByAction(target, 'snapshot')
	const outsiderSnapshot = getLatestPayloadByAction(outsider, 'snapshot')
	assert.equal(senderSnapshot.isHost, true)
	assert.equal(targetSnapshot.isHost, false)
	assert.equal(outsiderSnapshot.isHost, false)
	assert.equal(senderSnapshot.lobbyType, 'teams')
	assert.equal(targetSnapshot.isInGame, false)

	assert.equal(getLatestSnapshotPlayerPayload(sender, target.id).username, 'Guest')
	assertLatestPayloadEquals(sender, 'handyMPExtensionLobbyEnabled', {
		enabled: false,
	})
	assertLatestPayloadEquals(target, 'handyMPExtensionLobbyEnabled', {
		enabled: false,
	})
})

test('lobbyInfoAction without a lobby is a no-op', () => {
	const client = createRecordedClient()

	lobbyInfoAction(client)

	assertNoSent(client)
})

test('usernameAction clamps blind colour, stores metadata, and is quiet outside lobbies', () => {
	const { sender, target } = createLobbyMatch('teams', false)
	clearSent(target)

	usernameAction(
		{ username: 'Updated', blindCol: Number.POSITIVE_INFINITY, modHash: 'hash-a' },
		sender,
	)

	assert.equal(sender.username, 'Updated')
	assert.equal(sender.blindCol, 1)
	assert.equal(sender.modHash, 'hash-a')
	const senderPayload = getLatestSnapshotPlayerPayload(target, sender.id)
	assert.equal(senderPayload.username, 'Updated')
	assert.equal(senderPayload.blindCol, 1)
	assert.equal(senderPayload.modHash, 'hash-a')

	const solo = createRecordedClient()
	usernameAction({ username: 'Solo', blindCol: 8, modHash: 'hash-b' }, solo)
	assert.equal(solo.username, 'Solo')
	assert.equal(solo.blindCol, 8)
	assert.equal(solo.modHash, 'hash-b')
	assertNoSent(solo)
})

test('readyLobbyAction and unreadyLobbyAction stay quiet outside ready-gated lobbies', () => {
	const solo = createRecordedClient()
	readyLobbyAction(solo)
	unreadyLobbyAction(solo)
	assert.equal(solo.isReadyLobby, false)
	assertNoSentEnvelopes(solo)

	const { sender, target } = createLobbyMatch('teams', false)
	clearSent(sender, target)

	readyLobbyAction(target)
	unreadyLobbyAction(target)

	assert.equal(target.isReadyLobby, false)
	assertNoSentEnvelopes(sender, target)
})

test('syncClientAction and versionAction only mutate/report metadata', () => {
	const client = createRecordedClient()

	syncClientAction({ isCached: false }, client)
	assert.equal(client.isCached, false)
	assertNoSentEnvelopes(client)

	versionAction({ version: '0.0.9' }, client)
	assertSystemError(client, /compatible Multiplayer client/i)

	clearSent(client)
	versionAction({ version: '0.1.0' }, client)
	versionAction({ version: 'not-a-version' }, client)
	assertNoSentEnvelopes(client)
})

test('Handy extension enable and disable update lobby state and broadcast availability', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)
	clearSent(sender, target, outsider)

	handyMPExtensionDisableAction({}, sender)

	assert.equal(lobby.sessionState.handyAllowMPExtension.get(sender.id), false)
	assertLatestPayloadEquals(target, 'handyMPExtensionLobbyEnabled', {
		enabled: false,
	})

	clearSent(sender, target, outsider)
	handyMPExtensionEnableAction({}, sender)

	assert.equal(lobby.sessionState.handyAllowMPExtension.get(sender.id), true)
	assertLatestPayloadEquals(target, 'handyMPExtensionLobbyEnabled', {
		enabled: false,
	})

	clearSent(sender, target, outsider)
	handyMPExtensionEnableAction({}, target)
	handyMPExtensionEnableAction({}, outsider)

	assert.equal(lobby.sessionState.handyAllowMPExtension.get(target.id), true)
	assert.equal(lobby.sessionState.handyAllowMPExtension.get(outsider.id), true)
	assertLatestPayloadEquals(target, 'handyMPExtensionLobbyEnabled', {
		enabled: true,
	})
})

test('Handy extension toggles are quiet outside lobbies', () => {
	const client = createRecordedClient()

	handyMPExtensionDisableAction({}, client)
	handyMPExtensionEnableAction({}, client)

	assertNoSent(client)
})

test('rejoinLobbyAction restores a stale inactive slot without sending match state', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	target.username = 'InactiveSlot'
	target.isInMatch = false
	target.money = 23
	const reconnectToken = target.reconnectToken
	const savedState = buildSavedGameState(target)
	const timer = setTimeout(() => {}, 120000)

	try {
		removeLobbyPlayer(lobby, target.id)
		target.setLobby(null)
		lobby.isInGame = false
		setLobbyDisconnectedSlot(lobby, target.id, {
			timer,
			savedState,
		})
		clearSent(sender)

		const replacement = createRecordedClient()
		rejoinLobbyAction({ code: lobby.code, reconnectToken }, replacement)

		assert.equal(replacement.id, target.id)
		assert.equal(replacement.lobby, lobby)
		assert.equal(replacement.isInMatch, false)
		assert.equal(replacement.money, 23)
		assertSinglePayloadIncludes(replacement, 'rejoined', { isInGame: false })
		assertSinglePayloadEquals(replacement, 'moneyUpdate', {
			money: 23,
		})
		assertNoEnvelopeByAction(replacement, 'playerInfo')
		assertNoEnvelopeByAction(replacement, 'enemyInfo')
	} finally {
		clearTimeout(timer)
	}
})

test('keepAliveAction remains a legacy utility response', () => {
	const client = createRecordedClient()

	keepAliveAction(client)

	assertOnlyLegacyActions(client, [{ action: 'keepAliveAck' }])
})
