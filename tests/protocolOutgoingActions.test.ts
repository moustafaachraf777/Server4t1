import assert from 'node:assert/strict'
import test from 'node:test'
import type { ActionServerToClient } from '../src/actions.js'
import {
	PROTOCOL_V2_ACTION_ROUTE_ENTRIES,
	findProtocolV2DescriptorForAction,
} from '../src/protocol/v2/routeDescriptors.js'
import type { LegacyOnlyServerAction } from '../src/protocol/v2/serverSend.js'
import {
	PROTOCOL_V2_SERVER_ACTION_FAMILY_ENTRIES,
	findProtocolV2ServerActionFamily,
	sendServerAction,
} from '../src/protocol/v2/serverSend.js'
import {
	assertOnlyLegacyActions,
	createRecordedClient,
	getOnlySentProtocolEnvelope,
} from './helpers.js'

const player = {
	id: 'player-1',
	username: 'Alice',
	blindCol: 1,
	nemesisPlayerId: 'player-2',
	location: 'shop',
	modHash: 'mod-hash',
	isCached: false,
	isReadyLobby: true,
	isOwner: true,
	team: 1,
	isTeamLocked: false,
	isInMatch: true,
	isDisconnected: false,
}

const SERVER_ACTION_CASES: readonly ActionServerToClient[] = [
	{ action: 'connected' },
	{ action: 'error', message: 'Something failed' },
	{ action: 'version' },
	{
		action: 'joinedLobby',
		code: 'ABC123',
		type: 'attrition',
		lobbyType: 'teams',
		reconnectToken: 'token-1',
		playerId: 'player-1',
		options: { gamemode: 'attrition', timer: 60, enabled: true, note: null },
		players: [player],
		isHost: true,
		isInGame: false,
	},
	{
		action: 'rejoinedLobby',
		code: 'ABC123',
		type: 'attrition',
		lobbyType: 'teams',
		reconnectToken: 'token-1',
		playerId: 'player-1',
		options: { gamemode: 'attrition' },
		players: [player],
		isHost: true,
		isInGame: true,
	},
	{
		action: 'lobbyInfo',
		lobbyType: 'teams',
		players: [player],
		isHost: true,
		isInGame: true,
	},
	{ action: 'lobbyOptions', options: { gamemode: 'attrition', timer: 60 } },
	{ action: 'lobbyPlayerTeam', playerId: 'player-1', team: 2 },
	{
		action: 'lobbyNemesisAssignments',
		assignments: [{ playerId: 'player-1', nemesisPlayerId: 'player-2' }],
	},
	{ action: 'kickedFromLobby', message: 'Removed by host' },
	{
		action: 'enemyDisconnected',
		playerId: 'player-2',
		username: 'Bob',
		timeout: 30,
	},
	{ action: 'enemyReconnected', playerId: 'player-2', username: 'Bob' },
	{ action: 'handyMPExtensionLobbyEnabled', enabled: true },
	{ action: 'startGame', deck: 'b_red', stake: 1, seed: 'TESTSEED' },
	{ action: 'startBlind' },
	{ action: 'stopGame' },
	{ action: 'endPvP', lost: false },
	{
		action: 'enemyInfo',
		playerId: 'player-2',
		username: 'Bob',
		score: '100',
		handsLeft: 2,
		skips: 1,
		lives: 3,
		team: 1,
		teamLives: 6,
	},
	{ action: 'playerInfo', lives: 3 },
	{
		action: 'enemyLocation',
		playerId: 'player-2',
		username: 'Bob',
		location: 'blind_select',
	},
	{ action: 'startAnteTimer', time: 60 },
	{ action: 'pauseAnteTimer', time: 12 },
	{ action: 'speedrun' },
	{ action: 'moneyUpdate', money: 12, delta: 3, sourcePlayerId: 'player-2' },
	{ action: 'teamSkipBlind', blindRow: 'Small' },
	{
		action: 'teamCardSync',
		playerId: 'player-1',
		username: 'Alice',
		cardKey: 'card-1',
		actionType: 'sync',
		cardData: 'encoded-card',
	},
	{
		action: 'teamHandLevelSync',
		playerId: 'player-1',
		username: 'Alice',
		hand: 'High Card',
		level: 2,
	},
	{ action: 'winGame' },
	{ action: 'loseGame' },
	{ action: 'getEndGameJokers', requesterPlayerId: 'player-1' },
	{
		action: 'receiveEndGameJokers',
		keys: 'encoded-jokers',
		sourcePlayerId: 'player-2',
		requesterPlayerId: 'player-1',
	},
	{ action: 'getNemesisDeck', requesterPlayerId: 'player-1' },
	{
		action: 'receiveNemesisDeck',
		cards: 'encoded-deck',
		sourcePlayerId: 'player-2',
		requesterPlayerId: 'player-1',
	},
	{ action: 'endGameStatsRequested' },
	{
		action: 'nemesisEndGameStats',
		reroll_count: '1',
		reroll_cost_total: '6',
		vouchers: 'v1,v2',
	},
	{ action: 'sendPhantom', key: 'phantom-1', playerId: 'player-2' },
	{ action: 'removePhantom', key: 'phantom-1', playerId: 'player-2' },
	{ action: 'asteroid', playerId: 'player-2' },
	{ action: 'letsGoGamblingNemesis', playerId: 'player-2' },
	{ action: 'eatPizza', whole: 1, playerId: 'player-2' },
	{ action: 'soldJoker', playerId: 'player-2' },
	{ action: 'spentLastShop', amount: 5, playerId: 'player-2' },
	{ action: 'magnet' },
	{ action: 'magnetResponse', key: 'encoded-card' },
	{
		action: 'moddedAction',
		modId: 'example-mod',
		modAction: 'example-action',
		fromPlayerId: 'player-1',
		target: 'all',
		extra: 'payload',
	},
	{ action: 'jimboAppear', pos: 1, text: 'Hello' },
	{ action: 'jimboTalk', text: 'Message' },
	{ action: 'jimboMove', pos: 2 },
	{ action: 'jimboRemove' },
]

const LEGACY_ONLY_ACTION_CASES: readonly LegacyOnlyServerAction[] = [
	{ action: 'keepAlive' },
	{ action: 'keepAliveAck' },
]

const payloadWithoutAction = (action: ActionServerToClient) => {
	const { action: _action, ...payload } = action as Record<string, unknown> & {
		action: string
	}
	return payload
}

const serverDescriptorEntries = () =>
	PROTOCOL_V2_ACTION_ROUTE_ENTRIES.filter(
		(entry) => entry.protocol.direction === 'server_to_client',
	)

test('outgoing protocol v2 ownership covers every server-to-client descriptor', () => {
	const descriptorEntries = serverDescriptorEntries()
	const actionNames = new Set<string>(
		SERVER_ACTION_CASES.map((action) => action.action),
	)

	assert.equal(descriptorEntries.length, 49)
	assert.equal(PROTOCOL_V2_SERVER_ACTION_FAMILY_ENTRIES.length, 49)
	assert.equal(actionNames.size, 49)

	for (const entry of descriptorEntries) {
		assert.ok(
			actionNames.has(entry.actionName),
			`Missing outgoing protocol test action for ${entry.actionName}`,
		)
		assert.equal(
			findProtocolV2ServerActionFamily(entry.actionName),
			entry.protocol.family,
		)
	}
})

test('server-to-client actions send the expected protocol v2 envelope', async (t) => {
	for (const action of SERVER_ACTION_CASES) {
		await t.test(action.action, () => {
			const client = createRecordedClient()
			const descriptor = findProtocolV2DescriptorForAction(
				action.action as never,
				'server_to_client',
			)

			assert.ok(descriptor)

			sendServerAction(client, action)

			assert.deepEqual(getOnlySentProtocolEnvelope(client), {
				version: 2,
				family: descriptor.family,
				action: descriptor.action,
				schemaId: descriptor.schemaId,
				payload: payloadWithoutAction(action),
			})
		})
	}
})

test('legacy utility actions stay on the legacy sendAction path', async (t) => {
	for (const action of LEGACY_ONLY_ACTION_CASES) {
		await t.test(action.action, () => {
			const client = createRecordedClient()

			assert.equal(findProtocolV2ServerActionFamily(action.action), null)

			sendServerAction(client, action)

			assertOnlyLegacyActions(client, [action])
		})
	}
})
