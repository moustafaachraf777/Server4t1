import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import {
	createLobbyAction,
	joinLobbyAction,
	rejoinLobbyAction,
} from '../src/lobbyEntryHandlers.js'
import {
	disconnectFromLobbyAction,
	kickPlayerAction,
	leaveLobbyAction,
	makePlayerHostAction,
} from '../src/lobbyModerationHandlers.js'
import {
	keepAliveAction,
	readyLobbyAction,
	unreadyLobbyAction,
	usernameAction,
} from '../src/lobbySessionHandlers.js'
import {
	deleteLobbyDisconnectedSlot,
	getLobbyDisconnectedSlot,
} from '../src/lobbyReconnectState.js'
import { RECONNECT_GRACE_PERIOD } from '../src/lobbyReconnect/shared.js'
import { getLobbyByCode } from '../src/lobbyRegistry.js'
import {
	getLobbyPlayer,
	getLobbyPlayerCount,
	lobbyHasPlayer,
} from '../src/lobbyRosterState.js'
import {
	assertHasEnvelopeByAction,
	assertLatestPayloadIncludes,
	assertOnlyLegacyActions,
	assertSinglePayloadEquals,
	assertSinglePayloadIncludes,
	assertSystemError,
	clearSent,
	createLobbyMatch,
	createRecordedClient,
	getLatestSnapshotPlayerPayload,
	type RecordedClient,
} from './helpers.js'

const withMutedConsoleLog = (action: () => void) => {
	const originalLog = console.log
	console.log = () => {}
	try {
		action()
	} finally {
		console.log = originalLog
	}
}

const clearReservedReconnectSlot = (
	lobby: NonNullable<ReturnType<typeof createLobbyMatch>['lobby']>,
	playerId: string,
) => {
	const slot = getLobbyDisconnectedSlot(lobby, playerId)
	if (slot) {
		clearTimeout(slot.timer)
		deleteLobbyDisconnectedSlot(lobby, playerId)
	}
}

test('createLobbyAction creates host lobby state and sends initial joined snapshot', () => {
	const host = createRecordedClient()

	createLobbyAction(
		{
			gameMode: 'survival',
			lobbyType: 'teams',
			options: { max_players: 6, custom_seed: 'SEED' },
		},
		host,
	)

	assert.ok(host.lobby)
	assert.equal(host.isOwner, true)
	assert.equal(host.lobby.gameMode, 'survival')
	assert.equal(host.lobby.lobbyType, 'teams')
	assert.equal(host.lobby.options.max_players, 6)
	assert.equal(host.lobby.options.custom_seed, 'SEED')
	assert.equal(getLobbyByCode(host.lobby.code), host.lobby)

	const joined = assertSinglePayloadIncludes(host, 'joined', {
		code: host.lobby.code,
		playerId: host.id,
		isHost: true,
		isInGame: false,
	})
	assert.equal(
		(joined.options as Record<string, unknown>).gamemode,
		'gamemode_mp_survival',
	)
})

test('createLobbyAction rejects invalid game mode and lobby type without assigning lobby', () => {
	const invalidModeClient = createRecordedClient()
	const invalidTypeClient = createRecordedClient()

	createLobbyAction(
		{ gameMode: 'unknown' as never, lobbyType: 'teams' },
		invalidModeClient,
	)
	createLobbyAction(
		{ gameMode: 'attrition', lobbyType: 'invalid' as never },
		invalidTypeClient,
	)

	assert.equal(invalidModeClient.lobby, null)
	assertSystemError(invalidModeClient, /invalid game mode/i)
	assert.equal(invalidTypeClient.lobby, null)
	assertSystemError(invalidTypeClient, /invalid lobby type/i)
})

test('joinLobbyAction joins open lobby and syncs initial lobby/client state', () => {
	const host = createRecordedClient()
	const guest = createRecordedClient()
	createLobbyAction({ gameMode: 'attrition', lobbyType: 'teams' }, host)
	assert.ok(host.lobby)

	joinLobbyAction({ code: host.lobby.code }, guest)

	assert.equal(guest.lobby, host.lobby)
	assert.equal(guest.team, 1)
	assert.equal(getLobbyPlayerCount(host.lobby), 2)
	assertSinglePayloadIncludes(guest, 'joined', { code: host.lobby.code })
	assertSinglePayloadEquals(guest, 'moneyUpdate', {
		money: 0,
	})
	assertHasEnvelopeByAction(host, 'snapshot')
})

test('joinLobbyAction rejects missing, in-game, and full lobby joins without attaching client', () => {
	const missingClient = createRecordedClient()
	joinLobbyAction({ code: 'NOPE' }, missingClient)
	assert.equal(missingClient.lobby, null)
	assertSystemError(missingClient, /does not exist/i)

	const { lobby: inGameLobby } = createLobbyMatch('teams', true)
	const inGameGuest = createRecordedClient()
	joinLobbyAction({ code: inGameLobby.code }, inGameGuest)
	assert.equal(inGameGuest.lobby, null)
	assertSystemError(inGameGuest, /already started/i)

	const host = createRecordedClient()
	const guest = createRecordedClient()
	const overflow = createRecordedClient()
	createLobbyAction({ gameMode: 'attrition', lobbyType: '1v1' }, host)
	assert.ok(host.lobby)
	joinLobbyAction({ code: host.lobby.code }, guest)
	joinLobbyAction({ code: host.lobby.code }, overflow)

	assert.equal(overflow.lobby, null)
	assertSystemError(overflow, /1v1 lobby is full/i)
})

test('makePlayerHostAction enforces owner authority and transfers host state', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)

	makePlayerHostAction({ playerId: outsider.id }, target)
	assert.equal(lobby.sessionState.ownerId, sender.id)
	assert.equal(sender.isOwner, true)
	assert.equal(outsider.isOwner, false)
	assertSystemError(target, /only the host/i)

	makePlayerHostAction({ playerId: target.id }, sender)

	assert.equal(lobby.sessionState.ownerId, target.id)
	assert.equal(sender.isOwner, false)
	assert.equal(target.isOwner, true)
	assertLatestPayloadIncludes(sender, 'snapshot', { isHost: false })
	assertLatestPayloadIncludes(target, 'snapshot', { isHost: true })

	makePlayerHostAction({ playerId: 'missing-player' }, target)
	assert.equal(lobby.sessionState.ownerId, target.id)
})

test('kickPlayerAction enforces owner authority and removes connected targets cleanly', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)

	kickPlayerAction({ playerId: outsider.id }, target)
	assert.equal(lobbyHasPlayer(lobby, outsider.id), true)
	assertSystemError(target, /only the host/i)

	kickPlayerAction({ playerId: target.id }, sender)

	assert.equal(lobbyHasPlayer(lobby, target.id), false)
	assert.equal(target.lobby, null)
	assert.equal(target.isOwner, false)
	assert.equal(target.isInMatch, false)
	assert.equal(target.team, null)
	assertSinglePayloadEquals(target, 'kicked', {
		message: 'You have been kicked from the lobby.',
	})
	assertHasEnvelopeByAction(sender, 'snapshot')
})

test('kickPlayerAction can clear a reserved disconnected target slot', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	const disconnectedPlayerId = target.id

	try {
		withMutedConsoleLog(() => disconnectFromLobbyAction(target))
		assert.ok(getLobbyDisconnectedSlot(lobby, disconnectedPlayerId))

		kickPlayerAction({ playerId: disconnectedPlayerId }, sender)

		assert.equal(getLobbyDisconnectedSlot(lobby, disconnectedPlayerId), undefined)
		assert.equal(lobbyHasPlayer(lobby, disconnectedPlayerId), false)
		assertHasEnvelopeByAction(sender, 'snapshot')
	} finally {
		clearReservedReconnectSlot(lobby, disconnectedPlayerId)
	}
})

test('leaveLobbyAction removes players, reassigns owner, and removes empty lobbies', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', false)
	const code = lobby.code

	leaveLobbyAction(sender)

	assert.equal(sender.lobby, null)
	assert.equal(sender.isOwner, false)
	assert.equal(lobbyHasPlayer(lobby, sender.id), false)
	assert.equal(lobby.sessionState.ownerId, target.id)
	assert.equal(target.isOwner, true)
	assert.equal(getLobbyByCode(code), lobby)

	leaveLobbyAction(target)
	leaveLobbyAction(getLobbyPlayer(lobby, lobby.sessionState.ownerId) as RecordedClient)

	assert.equal(getLobbyByCode(code), undefined)
})

test('disconnectFromLobbyAction outside an active match leaves immediately without reserving reconnect state', () => {
	const { lobby, target } = createLobbyMatch('teams', false)

	disconnectFromLobbyAction(target)

	assert.equal(target.lobby, null)
	assert.equal(lobbyHasPlayer(lobby, target.id), false)
	assert.equal(getLobbyDisconnectedSlot(lobby, target.id), undefined)
})

test('disconnectFromLobbyAction during a match reserves state and broadcasts disconnect snapshot', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	target.username = 'Target'
	target.money = 14
	target.location = 'loc_ready'
	const reconnectToken = target.reconnectToken

	try {
		withMutedConsoleLog(() => disconnectFromLobbyAction(target))

		const slot = getLobbyDisconnectedSlot(lobby, target.id)
		assert.ok(slot)
		assert.equal(slot.savedState.id, target.id)
		assert.equal(slot.savedState.reconnectToken, reconnectToken)
		assert.equal(slot.savedState.money, 14)
		assert.equal(slot.savedState.location, 'loc_selecting')
		assert.equal(target.lobby, null)
		assert.equal(lobbyHasPlayer(lobby, target.id), false)

	const disconnectPayload = assertSinglePayloadIncludes(sender, 'enemyDisconnected', {
		playerId: target.id,
		username: 'Target',
	})
	assert.equal(typeof disconnectPayload.timeout, 'number')

		const disconnectedPlayer = getLatestSnapshotPlayerPayload(sender, target.id)
		assert.deepEqual(
			{
				isDisconnected: disconnectedPlayer.isDisconnected,
				location: disconnectedPlayer.location,
			},
			{
				isDisconnected: true,
				location: 'loc_disconnected',
			},
		)
	} finally {
		clearReservedReconnectSlot(lobby, target.id)
	}
})

test('disconnectFromLobbyAction expires reserved reconnect slots after grace period', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	const disconnectedPlayerId = target.id
	mock.timers.enable({ apis: ['setTimeout'] })

	try {
		withMutedConsoleLog(() => disconnectFromLobbyAction(target))

		assert.ok(getLobbyDisconnectedSlot(lobby, disconnectedPlayerId))
		assert.equal(lobbyHasPlayer(lobby, disconnectedPlayerId), false)
		assert.equal(target.lobby, null)
		clearSent(sender)

		withMutedConsoleLog(() => {
			mock.timers.tick(RECONNECT_GRACE_PERIOD)
		})

		assert.equal(getLobbyDisconnectedSlot(lobby, disconnectedPlayerId), undefined)
		assert.equal(lobbyHasPlayer(lobby, disconnectedPlayerId), false)
		assert.equal(target.lobby, null)
		assertHasEnvelopeByAction(sender, 'snapshot')
	} finally {
		clearReservedReconnectSlot(lobby, disconnectedPlayerId)
		mock.timers.reset()
	}
})

test('rejoinLobbyAction rejects invalid token without consuming reserved slot', () => {
	const { lobby, target } = createLobbyMatch('teams', true)
	withMutedConsoleLog(() => disconnectFromLobbyAction(target))
	const replacement = createRecordedClient()

	try {
		rejoinLobbyAction(
			{ code: lobby.code, reconnectToken: 'wrong-token' },
			replacement,
		)

		assert.equal(replacement.lobby, null)
		assertSystemError(replacement, /could not rejoin/i)
		assert.ok(getLobbyDisconnectedSlot(lobby, target.id))
	} finally {
		clearReservedReconnectSlot(lobby, target.id)
	}
})

test('rejoinLobbyAction rejects active same-lobby clients before consuming a reserved slot', () => {
	const { lobby, target, outsider } = createLobbyMatch('teams', true)
	const disconnectedPlayerId = target.id
	const reconnectToken = target.reconnectToken
	const activePlayerId = outsider.id

	try {
		withMutedConsoleLog(() => disconnectFromLobbyAction(target))

		rejoinLobbyAction({ code: lobby.code, reconnectToken }, outsider)

		assert.equal(outsider.id, activePlayerId)
		assert.equal(outsider.lobby, lobby)
		assert.ok(getLobbyDisconnectedSlot(lobby, disconnectedPlayerId))
		assertSystemError(outsider, /could not rejoin/i)
	} finally {
		clearReservedReconnectSlot(lobby, disconnectedPlayerId)
	}
})

test('rejoinLobbyAction accepts active-socket handoff before disconnect reservation', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	target.username = 'Returning'
	target.lives = 2
	target.money = 23
	target.ante = 5
	target.location = 'loc_ready'
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'
	target.isReady = true
	target.firstReady = true
	const originalId = target.id
	const reconnectToken = target.reconnectToken
	const replacement = createRecordedClient()
	clearSent(sender, target, replacement)

	rejoinLobbyAction({ code: lobby.code, reconnectToken }, replacement)

	assert.equal(replacement.id, originalId)
	assert.equal(replacement.reconnectToken, reconnectToken)
	assert.equal(replacement.username, 'Returning')
	assert.equal(replacement.lives, 2)
	assert.equal(replacement.money, 23)
	assert.equal(replacement.ante, 5)
	assert.equal(replacement.location, 'loc_selecting')
	assert.equal(replacement.isReady, false)
	assert.equal(replacement.firstReady, false)
	assert.equal(replacement.readyBlindRow, null)
	assert.equal(replacement.readyBlindKind, null)
	assert.equal(replacement.lobby, lobby)
	assert.equal(target.lobby, null)
	assert.equal(getLobbyPlayer(lobby, originalId), replacement)
	assert.equal(getLobbyDisconnectedSlot(lobby, originalId), undefined)

	assertSinglePayloadIncludes(replacement, 'rejoined', { playerId: originalId })
	assertSinglePayloadEquals(replacement, 'moneyUpdate', {
		money: 23,
	})
	assertSinglePayloadEquals(sender, 'enemyReconnected', {
		playerId: originalId,
		username: 'Returning',
	})

	withMutedConsoleLog(() => disconnectFromLobbyAction(target))
	assert.equal(getLobbyPlayer(lobby, originalId), replacement)
	assert.equal(replacement.lobby, lobby)
	assert.equal(getLobbyDisconnectedSlot(lobby, originalId), undefined)
})

test('rejoinLobbyAction restores saved state, clears slot, and broadcasts reconnect', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	target.username = 'Returning'
	target.lives = 2
	target.money = 17
	target.ante = 4
	target.location = 'shop'
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'
	target.isReady = true
	target.firstReady = true
	const originalId = target.id
	const reconnectToken = target.reconnectToken

	withMutedConsoleLog(() => disconnectFromLobbyAction(target))
	const replacement = createRecordedClient()

	rejoinLobbyAction({ code: lobby.code, reconnectToken }, replacement)

	assert.equal(replacement.id, originalId)
	assert.equal(replacement.reconnectToken, reconnectToken)
	assert.equal(replacement.username, 'Returning')
	assert.equal(replacement.lives, 2)
	assert.equal(replacement.money, 17)
	assert.equal(replacement.ante, 4)
	assert.equal(replacement.location, 'shop')
	assert.equal(replacement.isReady, false)
	assert.equal(replacement.firstReady, false)
	assert.equal(replacement.readyBlindRow, null)
	assert.equal(replacement.readyBlindKind, null)
	assert.equal(replacement.lobby, lobby)
	assert.equal(lobbyHasPlayer(lobby, originalId), true)
	assert.equal(getLobbyDisconnectedSlot(lobby, originalId), undefined)

	assertSinglePayloadIncludes(replacement, 'rejoined', { playerId: originalId })
	assertSinglePayloadEquals(replacement, 'moneyUpdate', {
		money: 17,
	})
	assertSinglePayloadEquals(sender, 'enemyReconnected', {
		playerId: originalId,
		username: 'Returning',
	})
})

test('rejoinLobbyAction detaches replacement sockets from their previous lobby before restoring saved state', () => {
	const { lobby, target } = createLobbyMatch('teams', true)
	target.username = 'Returning'
	target.money = 31
	const originalId = target.id
	const reconnectToken = target.reconnectToken

	try {
		withMutedConsoleLog(() => disconnectFromLobbyAction(target))
		assert.ok(getLobbyDisconnectedSlot(lobby, originalId))

		const otherHost = createRecordedClient()
		const replacement = createRecordedClient()
		createLobbyAction({ gameMode: 'attrition', lobbyType: 'teams' }, otherHost)
		assert.ok(otherHost.lobby)
		joinLobbyAction({ code: otherHost.lobby.code }, replacement)
		const previousLobby = otherHost.lobby
		const previousReplacementId = replacement.id

		rejoinLobbyAction({ code: lobby.code, reconnectToken }, replacement)

		assert.equal(replacement.id, originalId)
		assert.equal(replacement.lobby, lobby)
		assert.equal(replacement.username, 'Returning')
		assert.equal(replacement.money, 31)
		assert.equal(lobbyHasPlayer(lobby, originalId), true)
		assert.equal(lobbyHasPlayer(previousLobby, previousReplacementId), false)
		assert.equal(getLobbyPlayerCount(previousLobby), 1)
		assert.equal(getLobbyDisconnectedSlot(lobby, originalId), undefined)
		assertSinglePayloadIncludes(replacement, 'rejoined', { playerId: originalId })
	} finally {
		clearReservedReconnectSlot(lobby, originalId)
	}
})

test('rejoinLobbyAction reports missing lobby without attaching client', () => {
	const replacement = createRecordedClient()

	rejoinLobbyAction(
		{ code: 'MISSING', reconnectToken: 'token' },
		replacement,
	)

	assert.equal(replacement.lobby, null)
	assertSystemError(replacement, /lobby no longer exists/i)
})

test('usernameAction stores sanitized lobby metadata and broadcasts lobby snapshot', () => {
	const { sender, target } = createLobbyMatch('teams', false)
	clearSent(target)

	usernameAction(
		{ username: 'Updated', blindCol: 99, modHash: 'hash-1' },
		sender,
	)

	assert.equal(sender.username, 'Updated')
	assert.equal(sender.blindCol, 25)
	assert.equal(sender.modHash, 'hash-1')

	const senderSnapshotPlayer = getLatestSnapshotPlayerPayload(target, sender.id)
	assert.deepEqual(
		{
			username: senderSnapshotPlayer.username,
			blindCol: senderSnapshotPlayer.blindCol,
			modHash: senderSnapshotPlayer.modHash,
		},
		{
			username: 'Updated',
			blindCol: 25,
			modHash: 'hash-1',
		},
	)
})

test('readyLobbyAction and unreadyLobbyAction only mutate ready state when lobby requires ready', () => {
	const host = createRecordedClient()
	const guest = createRecordedClient()
	createLobbyAction({ gameMode: 'attrition', lobbyType: '1v1' }, host)
	assert.ok(host.lobby)
	joinLobbyAction({ code: host.lobby.code }, guest)
	clearSent(host)

	readyLobbyAction(guest)
	assert.equal(guest.isReadyLobby, true)
	assert.equal(getLatestSnapshotPlayerPayload(host, guest.id).isReadyLobby, true)

	unreadyLobbyAction(guest)
	assert.equal(guest.isReadyLobby, false)
	assert.equal(getLatestSnapshotPlayerPayload(host, guest.id).isReadyLobby, false)

	const teamsContext = createLobbyMatch('teams', false)
	readyLobbyAction(teamsContext.target)
	assert.equal(teamsContext.target.isReadyLobby, false)
})

test('keepAliveAction replies on the legacy utility action path', () => {
	const client = createRecordedClient()

	keepAliveAction(client)

	assertOnlyLegacyActions(client, [{ action: 'keepAliveAck' }])
})
