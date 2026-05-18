import assert from 'node:assert/strict'
import test from 'node:test'
import {
	getNemesisDeckAction,
	receiveNemesisDeckAction,
} from '../src/endGame/deck.js'
import {
	getEndGameJokersAction,
	receiveEndGameJokersAction,
} from '../src/endGame/jokers.js'
import {
	receiveNemesisStatsActionHandler,
	requestNemesisStatsActionHandler,
} from '../src/endGame/stats.js'
import { startGameAction } from '../src/gameFlowHandlers.js'
import {
	createLobbyMatch,
	createRecordedClient,
	assertSinglePayloadEquals,
	assertNoSent,
	type RecordedClient,
} from './helpers.js'

type SnapshotRoutingCase = {
	name: string
	requestAction: string
	responseAction: string
	snapshotField: 'jokers' | 'deck'
	responseField: 'keys' | 'cards'
	snapshotValue: string
	request: (targetPlayerId: string | undefined, client: RecordedClient) => void
	receive: (
		args: {
			snapshot: string
			sourcePlayerId?: string
			requesterPlayerId?: string
		},
		client: RecordedClient,
	) => void
}

const SNAPSHOT_CASES: readonly SnapshotRoutingCase[] = [
	{
		name: 'end-game jokers',
		requestAction: 'getEndGameJokers',
		responseAction: 'receiveEndGameJokers',
		snapshotField: 'jokers',
		responseField: 'keys',
		snapshotValue: 'encoded-jokers',
		request: (targetPlayerId, client) => {
			getEndGameJokersAction({ targetPlayerId }, client)
		},
		receive: ({ snapshot, sourcePlayerId, requesterPlayerId }, client) => {
			receiveEndGameJokersAction(
				{
					keys: snapshot,
					sourcePlayerId,
					requesterPlayerId,
				},
				client,
			)
		},
	},
	{
		name: 'nemesis deck',
		requestAction: 'getNemesisDeck',
		responseAction: 'receiveNemesisDeck',
		snapshotField: 'deck',
		responseField: 'cards',
		snapshotValue: 'encoded-deck',
		request: (targetPlayerId, client) => {
			getNemesisDeckAction({ targetPlayerId }, client)
		},
		receive: ({ snapshot, sourcePlayerId, requesterPlayerId }, client) => {
			receiveNemesisDeckAction(
				{
					cards: snapshot,
					sourcePlayerId,
					requesterPlayerId,
				},
				client,
			)
		},
	},
]

for (const routingCase of SNAPSHOT_CASES) {
	test(`${routingCase.name} request relays to explicit target when cache is empty`, () => {
		const { sender, target, outsider } = createLobbyMatch()

		routingCase.request(target.id, sender)

		assertSinglePayloadEquals(target, routingCase.requestAction, {
			requesterPlayerId: sender.id,
		})
		assertNoSent(sender, outsider)
	})

	test(`${routingCase.name} request broadcasts to active enemies when no target is supplied`, () => {
		const { sender, target, outsider } = createLobbyMatch()

		routingCase.request(undefined, sender)

		assertSinglePayloadEquals(target, routingCase.requestAction, {
			requesterPlayerId: sender.id,
		})
		assertSinglePayloadEquals(outsider, routingCase.requestAction, {
			requesterPlayerId: sender.id,
		})
		assertNoSent(sender)
	})

	test(`${routingCase.name} request returns cached snapshot without relaying to target`, () => {
		const { lobby, sender, target } = createLobbyMatch()
		lobby.storeEndGameSnapshot(target.id, {
			[routingCase.snapshotField]: routingCase.snapshotValue,
		})

		routingCase.request(target.id, sender)

		assertSinglePayloadEquals(sender, routingCase.responseAction, {
			[routingCase.responseField]: routingCase.snapshotValue,
			sourcePlayerId: target.id,
		})
		assertNoSent(target)
	})

	test(`${routingCase.name} request can return cached snapshot for disconnected target ids`, () => {
		const { lobby, sender, target } = createLobbyMatch()
		const disconnectedTargetId = 'disconnected-target'
		lobby.storeEndGameSnapshot(disconnectedTargetId, {
			[routingCase.snapshotField]: routingCase.snapshotValue,
		})

		routingCase.request(disconnectedTargetId, sender)

		assertSinglePayloadEquals(sender, routingCase.responseAction, {
			[routingCase.responseField]: routingCase.snapshotValue,
			sourcePlayerId: disconnectedTargetId,
		})
		assertNoSent(target)
	})

	test(`${routingCase.name} request to missing uncached target is blocked without forwarding`, () => {
		const { sender, target, outsider } = createLobbyMatch()

		routingCase.request('missing-target', sender)

		assertNoSent(sender, target, outsider)
	})

	test(`${routingCase.name} request without lobby is ignored without outbound traffic`, () => {
		const client = createRecordedClient()

		routingCase.request('missing-target', client)

		assertNoSent(client)
	})

	test(`${routingCase.name} response stores under real client id and forwards to requester`, () => {
		const { lobby, sender, target } = createLobbyMatch()

		routingCase.receive(
			{
				snapshot: routingCase.snapshotValue,
				sourcePlayerId: 'forged-source',
				requesterPlayerId: sender.id,
			},
			target,
		)

		assert.deepEqual(lobby.getEndGameSnapshot(target.id), {
			[routingCase.snapshotField]: routingCase.snapshotValue,
		})
		assert.equal(lobby.getEndGameSnapshot('forged-source'), undefined)
		assertSinglePayloadEquals(sender, routingCase.responseAction, {
			[routingCase.responseField]: routingCase.snapshotValue,
			sourcePlayerId: target.id,
		})
		assertNoSent(target)
	})

	test(`${routingCase.name} response with stale requester still stores authoritative snapshot`, () => {
		const { lobby, target } = createLobbyMatch()

		routingCase.receive(
			{
				snapshot: routingCase.snapshotValue,
				requesterPlayerId: 'missing-requester',
			},
			target,
		)

		assert.deepEqual(lobby.getEndGameSnapshot(target.id), {
			[routingCase.snapshotField]: routingCase.snapshotValue,
		})
		assertNoSent(target)
	})

	test(`${routingCase.name} response without requester stores but does not forward`, () => {
		const { lobby, target } = createLobbyMatch()

		routingCase.receive({ snapshot: routingCase.snapshotValue }, target)

		assert.deepEqual(lobby.getEndGameSnapshot(target.id), {
			[routingCase.snapshotField]: routingCase.snapshotValue,
		})
		assertNoSent(target)
	})

	test(`${routingCase.name} response without lobby is ignored without outbound traffic`, () => {
		const client = createRecordedClient()

		routingCase.receive({ snapshot: routingCase.snapshotValue }, client)

		assertNoSent(client)
	})
}

test('end-game snapshots keep joker and deck payloads for the same player', () => {
	const { lobby, sender, target } = createLobbyMatch()

	receiveEndGameJokersAction(
		{
			keys: 'encoded-jokers',
			requesterPlayerId: sender.id,
		},
		target,
	)
	receiveNemesisDeckAction(
		{
			cards: 'encoded-deck',
			requesterPlayerId: sender.id,
		},
		target,
	)

	assert.deepEqual(lobby.getEndGameSnapshot(target.id), {
		jokers: 'encoded-jokers',
		deck: 'encoded-deck',
	})
})

test('starting a new match clears stale end-game snapshots', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', false)
	lobby.storeEndGameSnapshot(target.id, {
		jokers: 'old-jokers',
		deck: 'old-deck',
	})

	startGameAction(sender)

	assert.equal(lobby.getEndGameSnapshot(target.id), undefined)
})

test('nemesis stats request relays to explicit target only', () => {
	const { sender, target, outsider } = createLobbyMatch()

	requestNemesisStatsActionHandler({ targetPlayerId: target.id }, sender)

	assertSinglePayloadEquals(target, 'endGameStatsRequested', {})
	assertNoSent(sender, outsider)
})

test('nemesis stats request broadcasts to active enemies when no target is supplied', () => {
	const { sender, target, outsider } = createLobbyMatch()

	requestNemesisStatsActionHandler({}, sender)

	assertSinglePayloadEquals(target, 'endGameStatsRequested', {})
	assertSinglePayloadEquals(outsider, 'endGameStatsRequested', {})
	assertNoSent(sender)
})

test('nemesis stats request to missing target is ignored without fallback broadcast', () => {
	const { sender, target, outsider } = createLobbyMatch()

	requestNemesisStatsActionHandler({ targetPlayerId: 'missing-target' }, sender)

	assertNoSent(sender, target, outsider)
})

test('nemesis stats request without lobby is ignored without outbound traffic', () => {
	const client = createRecordedClient()

	requestNemesisStatsActionHandler({ targetPlayerId: 'missing-target' }, client)

	assertNoSent(client)
})

test('nemesis stats response forwards reported stats to active enemies only', () => {
	const { sender, target, outsider } = createLobbyMatch()
	const stats = {
		reroll_count: '2',
		reroll_cost_total: '8',
		vouchers: 'voucher-a,voucher-b',
	}

	receiveNemesisStatsActionHandler(stats, target)

	assertSinglePayloadEquals(sender, 'nemesisEndGameStats', stats)
	assertSinglePayloadEquals(outsider, 'nemesisEndGameStats', stats)
	assertNoSent(target)
})

test('nemesis stats response without lobby is ignored without outbound traffic', () => {
	const client = createRecordedClient()

	receiveNemesisStatsActionHandler(
		{
			reroll_count: '2',
			reroll_cost_total: '8',
			vouchers: 'voucher-a,voucher-b',
		},
		client,
	)

	assertNoSent(client)
})
