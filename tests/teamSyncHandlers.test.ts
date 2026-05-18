import assert from 'node:assert/strict'
import test from 'node:test'
import {
	MAX_HAND_KEY_LENGTH,
	MAX_TEAM_CARD_DATA_LENGTH,
	MAX_TEAM_CARD_KEY_LENGTH,
} from '../src/protocol/v2/serverRoutes/limits.js'
import {
	syncTeamDeckForClient,
	syncTeamHandLevelsForClient,
	teamCardSyncAction,
	teamHandLevelSyncAction,
} from '../src/teamCardSyncHandlers.js'
import {
	assertClientProtocolActionHandled,
	assertClientProtocolPayloadRejected,
	assertEnvelopeCountByAction,
	assertNoEnvelopeByAction,
	assertPayloadAtEquals,
	assertSinglePayloadEquals,
	clearSent,
	createLobbyMatch,
} from './helpers.js'

test('teamCardSyncAction stores team deck state and forwards only to active teammates', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch()
	sender.username = 'Sender'

	teamCardSyncAction(
		{ cardKey: 'card-1', actionType: 'sync', cardData: 'encoded-card' },
		sender,
	)

	assert.equal(lobby.teamState.getDeck(1)?.get('card-1'), 'encoded-card')
	assertSinglePayloadEquals(target, 'teamCard', {
		playerId: sender.id,
		username: 'Sender',
		cardKey: 'card-1',
		actionType: 'sync',
		cardData: 'encoded-card',
	})
	assertNoEnvelopeByAction(sender, 'teamCard')
	assertNoEnvelopeByAction(outsider, 'teamCard')
})

test('teamCardSyncAction records removed cards and replays cached deck state', () => {
	const { lobby, sender, target } = createLobbyMatch()

	teamCardSyncAction(
		{ cardKey: 'removed-card', actionType: 'removed' },
		sender,
	)

	assert.equal(lobby.teamState.getDeck(1)?.get('removed-card'), null)
	assertSinglePayloadEquals(target, 'teamCard', {
		playerId: sender.id,
		username: sender.username,
		cardKey: 'removed-card',
		actionType: 'removed',
		cardData: undefined,
	})

	const rejoiningClient = target
	clearSent(rejoiningClient)
	syncTeamDeckForClient(rejoiningClient)

	assertSinglePayloadEquals(rejoiningClient, 'teamCard', {
		playerId: 'SERVER',
		username: 'SERVER',
		cardKey: 'removed-card',
		actionType: 'removed',
		cardData: undefined,
	})
})

test('teamCardSyncAction ignores invalid runtime contexts and sync payloads', async (t) => {
	await t.test('non-teams lobby', () => {
		const { lobby, sender, target } = createLobbyMatch('ffa')

		teamCardSyncAction(
			{ cardKey: 'card-1', actionType: 'sync', cardData: 'encoded-card' },
			sender,
		)

		assert.equal(lobby.teamState.getDeck(1), undefined)
		assertNoEnvelopeByAction(target, 'teamCard')
	})

	await t.test('not in game lobby', () => {
		const { lobby, sender, target } = createLobbyMatch('teams', false)

		teamCardSyncAction(
			{ cardKey: 'card-1', actionType: 'sync', cardData: 'encoded-card' },
			sender,
		)

		assert.equal(lobby.teamState.getDeck(1), undefined)
		assertNoEnvelopeByAction(target, 'teamCard')
	})

	await t.test('sender not in match', () => {
		const { lobby, sender, target } = createLobbyMatch()
		sender.isInMatch = false

		teamCardSyncAction(
			{ cardKey: 'card-1', actionType: 'sync', cardData: 'encoded-card' },
			sender,
		)

		assert.equal(lobby.teamState.getDeck(1), undefined)
		assertNoEnvelopeByAction(target, 'teamCard')
	})

	await t.test('sync action without card data', () => {
		const { lobby, sender, target } = createLobbyMatch()

		teamCardSyncAction({ cardKey: 'card-1', actionType: 'sync' }, sender)

		assert.equal(lobby.teamState.getDeck(1)?.get('card-1'), undefined)
		assertNoEnvelopeByAction(target, 'teamCard')
	})
})

test('teamHandLevelSyncAction stores latest reported hand levels and replays cached levels', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch()
	sender.username = 'Sender'

	teamHandLevelSyncAction({ hand: 'Flush', level: 2 }, sender)
	teamHandLevelSyncAction({ hand: 'Flush', level: 1 }, sender)
	teamHandLevelSyncAction({ hand: 'Flush', level: -2.9 }, sender)
	teamHandLevelSyncAction({ hand: 'Flush', level: -2 }, sender)
	teamHandLevelSyncAction({ hand: '', level: 9 }, sender)
	teamHandLevelSyncAction({ hand: 'Straight', level: 0 }, sender)

	assert.equal(lobby.teamState.getHandLevels(1)?.get('Flush'), -2)
	assert.equal(lobby.teamState.getHandLevels(1)?.get('Straight'), 0)
	assertEnvelopeCountByAction(target, 'teamHandLevel', 4)
	assertNoEnvelopeByAction(outsider, 'teamHandLevel')
	assertPayloadAtEquals(target, 'teamHandLevel', 1, {
		playerId: sender.id,
		username: 'Sender',
		hand: 'Flush',
		level: 1,
	})
	assertPayloadAtEquals(target, 'teamHandLevel', 2, {
		playerId: sender.id,
		username: 'Sender',
		hand: 'Flush',
		level: -2,
	})

	clearSent(target)
	syncTeamHandLevelsForClient(target)

	assertEnvelopeCountByAction(target, 'teamHandLevel', 2)
	assertPayloadAtEquals(target, 'teamHandLevel', 0, {
		playerId: 'SERVER',
		username: 'SERVER',
		hand: 'Flush',
		level: -2,
	})
	assertPayloadAtEquals(target, 'teamHandLevel', 1, {
		playerId: 'SERVER',
		username: 'SERVER',
		hand: 'Straight',
		level: 0,
	})
})

test('protocol v2 teamCard route rejects malformed payloads and accepts valid syncs', () => {
	const { lobby, sender, target } = createLobbyMatch()

	assertClientProtocolPayloadRejected(
		'teamCardSync',
		{ cardKey: 'card-1', actionType: 'sync' },
		sender,
	)

	assert.equal(lobby.teamState.getDeck(1), undefined)
	assertNoEnvelopeByAction(target, 'teamCard')

	assertClientProtocolActionHandled(
		'teamCardSync',
		{ cardKey: 'card-1', actionType: 'sync', cardData: 'encoded-card' },
		sender,
	)

	assert.equal(lobby.teamState.getDeck(1)?.get('card-1'), 'encoded-card')
	assertSinglePayloadEquals(target, 'teamCard', {
		playerId: sender.id,
		username: sender.username,
		cardKey: 'card-1',
		actionType: 'sync',
		cardData: 'encoded-card',
	})
})

test('protocol v2 teamCard route rejects oversized card keys and payloads', () => {
	for (const payload of [
		{
			cardKey: 'k'.repeat(MAX_TEAM_CARD_KEY_LENGTH + 1),
			actionType: 'sync',
			cardData: 'encoded-card',
		},
		{
			cardKey: 'card-1',
			actionType: 'sync',
			cardData: 'x'.repeat(MAX_TEAM_CARD_DATA_LENGTH + 1),
		},
	]) {
		const { lobby, sender, target } = createLobbyMatch()

		assertClientProtocolPayloadRejected(
			'teamCardSync',
			payload,
			sender,
		)

		assert.equal(lobby.teamState.getDeck(1), undefined)
		assertNoEnvelopeByAction(target, 'teamCard')
	}
})

test('protocol v2 teamHandLevel route rejects malformed payloads and accepts finite reported levels', () => {
	const { lobby, sender, target } = createLobbyMatch()

	assertClientProtocolPayloadRejected(
		'teamHandLevelSync',
		{ hand: 'Flush', level: '0' },
		sender,
	)

	assert.equal(lobby.teamState.getHandLevels(1), undefined)
	assertNoEnvelopeByAction(target, 'teamHandLevel')

	assertClientProtocolActionHandled(
		'teamHandLevelSync',
		{ hand: 'Flush', level: -3.8 },
		sender,
	)

	assert.equal(lobby.teamState.getHandLevels(1)?.get('Flush'), -3)
	assertSinglePayloadEquals(target, 'teamHandLevel', {
		playerId: sender.id,
		username: sender.username,
		hand: 'Flush',
		level: -3,
	})
})

test('protocol v2 teamHandLevel route rejects oversized hand keys', () => {
	const { lobby, sender, target } = createLobbyMatch()

	assertClientProtocolPayloadRejected(
		'teamHandLevelSync',
		{ hand: 'h'.repeat(MAX_HAND_KEY_LENGTH + 1), level: 3 },
		sender,
	)

	assert.equal(lobby.teamState.getHandLevels(1), undefined)
	assertNoEnvelopeByAction(target, 'teamHandLevel')
})
