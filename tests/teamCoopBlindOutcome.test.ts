import assert from 'node:assert/strict'
import test from 'node:test'
import { InsaneInt } from '../src/InsaneInt.js'
import {
	handleTeamCoopBlindPlayHand,
	startTeamCoopBlindIfReady,
} from '../src/teamBlindFlowHandlers.js'
import {
	assertEnvelopeCountByAction,
	assertNoEnvelopeByAction,
	assertSinglePayloadIncludes,
	clearSent,
	createRecordedClient,
	createLobbyMatch,
	setTeamLivesForTest,
} from './helpers.js'
import { attachFreshClientToLobby } from '../src/lobbyClientAttachment.js'

test('startTeamCoopBlindIfReady starts only the caller team and resets team blind state', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	sender.score = InsaneInt.fromString('50')
	target.handsLeft = 0
	sender.readyBlindHandsLeft = 6
	target.readyBlindHandsLeft = 7
	lobby.teamState.setBlindTarget(1, InsaneInt.fromString('100'))
	lobby.teamState.addResolvedCoopTeam(1)
	clearSent(sender, target, outsider)

	assert.equal(startTeamCoopBlindIfReady(sender, 'small'), true)

	for (const teammate of [sender, target]) {
		assert.equal(teammate.coopBlindActive, true)
		assert.equal(teammate.score.toString(), '0')
		assertEnvelopeCountByAction(teammate, 'startBlind', 1)
	}
	assert.equal(sender.handsLeft, 6)
	assert.equal(target.handsLeft, 7)
	assertSinglePayloadIncludes(sender, 'enemyInfo', {
		playerId: target.id,
		handsLeft: 7,
		score: '0',
	})
	assertSinglePayloadIncludes(target, 'enemyInfo', {
		playerId: sender.id,
		handsLeft: 6,
		score: '0',
	})
	assert.equal(outsider.coopBlindActive, false)
	assertNoEnvelopeByAction(outsider, 'startBlind')
	assert.equal(lobby.teamState.getBlindTarget(1), undefined)
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), false)
})

test('handleTeamCoopBlindPlayHand stores target and waits for more teammate hands before resolving', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	sender.coopBlindActive = true
	target.coopBlindActive = true
	sender.score = InsaneInt.fromString('10')
	target.score = InsaneInt.fromString('5')
	sender.handsLeft = 0
	target.handsLeft = 1
	clearSent(sender, target)

	assert.equal(handleTeamCoopBlindPlayHand('100', sender), true)

	assert.equal(lobby.teamState.getBlindTarget(1)?.toString(), '100')
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), false)
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})

test('handleTeamCoopBlindPlayHand preserves modded blind target notation', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	sender.coopBlindActive = true
	target.coopBlindActive = true
	sender.score = InsaneInt.fromString('e1e20')
	target.score = InsaneInt.fromString('5')
	sender.handsLeft = 0
	target.handsLeft = 1
	clearSent(sender, target)

	assert.equal(handleTeamCoopBlindPlayHand('e1e30', sender), true)

	assert.equal(lobby.teamState.getBlindTarget(1)?.toString(), 'e1e30')
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), false)
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})

test('handleTeamCoopBlindPlayHand preserves non-positive modded blind targets until resolution', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	sender.coopBlindActive = true
	target.coopBlindActive = true
	sender.score = InsaneInt.fromString('-150')
	target.score = InsaneInt.fromString('0')
	sender.handsLeft = 0
	target.handsLeft = 1
	clearSent(sender, target)

	assert.equal(handleTeamCoopBlindPlayHand('-100', sender), true)

	assert.equal(lobby.teamState.getBlindTarget(1)?.toString(), '-100')
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), false)
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})

test('handleTeamCoopBlindPlayHand ignores malformed blind targets instead of caching NaN state', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	sender.coopBlindActive = true
	target.coopBlindActive = true
	sender.score = InsaneInt.fromString('0')
	target.score = InsaneInt.fromString('0')
	sender.handsLeft = 0
	target.handsLeft = 1
	clearSent(sender, target)

	assert.equal(handleTeamCoopBlindPlayHand('not-a-number', sender), true)

	assert.equal(lobby.teamState.getBlindTarget(1), undefined)
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), false)
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})

test('handleTeamCoopBlindPlayHand clears coop state and sends team success when score beats target', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	for (const player of [sender, target]) {
		player.coopBlindActive = true
		player.handsLeft = 1
		clearSent(player)
	}
	sender.score = InsaneInt.fromString('60')
	target.score = InsaneInt.fromString('50')
	clearSent(outsider)

	assert.equal(handleTeamCoopBlindPlayHand('100', sender), true)

	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), true)
	assert.equal(lobby.teamState.getBlindTarget(1), undefined)
	for (const teammate of [sender, target]) {
		assert.equal(teammate.coopBlindActive, false)
		assertSinglePayloadIncludes(teammate, 'endPvp', { lost: false })
	}
	assertNoEnvelopeByAction(outsider, 'endPvp')
})

test('handleTeamCoopBlindPlayHand costs one team life and reports loss when all teammates miss target', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	setTeamLivesForTest(lobby, 1, 2)
	setTeamLivesForTest(lobby, 2, 2)
	for (const player of [sender, target]) {
		player.coopBlindActive = true
		player.handsLeft = 0
		clearSent(player)
	}
	sender.score = InsaneInt.fromString('20')
	target.score = InsaneInt.fromString('20')
	clearSent(outsider)

	assert.equal(handleTeamCoopBlindPlayHand('100', sender), true)

	assert.equal(lobby.teamState.getLives(1), 1)
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), true)
	for (const teammate of [sender, target]) {
		assert.equal(teammate.coopBlindActive, false)
		assertSinglePayloadIncludes(teammate, 'playerInfo', {
			lives: 1,
			lifeLossReason: 'team_coop_blind_failed',
			previousLives: 2,
			team: 1,
		})
		assertSinglePayloadIncludes(teammate, 'endPvp', { lost: true })
	}
	assertNoEnvelopeByAction(outsider, 'win')
})

test('handleTeamCoopBlindPlayHand resolves team game over when a team loses its final life', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	setTeamLivesForTest(lobby, 1, 1)
	setTeamLivesForTest(lobby, 2, 2)
	for (const player of [sender, target]) {
		player.coopBlindActive = true
		player.handsLeft = 0
		clearSent(player)
	}
	clearSent(outsider)

	assert.equal(handleTeamCoopBlindPlayHand('100', sender), true)

	assert.equal(lobby.isInGame, false)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertEnvelopeCountByAction(target, 'lose', 1)
	assertEnvelopeCountByAction(outsider, 'win', 1)
})

test('handleTeamCoopBlindPlayHand removes an eliminated team from active match state when other teams remain', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	const remainingOpponent = createRecordedClient()
	attachFreshClientToLobby(lobby, remainingOpponent)
	remainingOpponent.isInMatch = true
	remainingOpponent.team = 3
	setTeamLivesForTest(lobby, 1, 1)
	setTeamLivesForTest(lobby, 2, 2)
	setTeamLivesForTest(lobby, 3, 2)
	for (const player of [sender, target]) {
		player.coopBlindActive = true
		player.firstReady = true
		player.handsLeft = 0
		clearSent(player)
	}
	clearSent(outsider, remainingOpponent)

	assert.equal(handleTeamCoopBlindPlayHand('100', sender), true)

	assert.equal(lobby.isInGame, true)
	for (const eliminatedTeammate of [sender, target]) {
		assert.equal(eliminatedTeammate.isInMatch, false)
		assert.equal(eliminatedTeammate.firstReady, false)
		assert.equal(eliminatedTeammate.coopBlindActive, false)
		assertEnvelopeCountByAction(eliminatedTeammate, 'lose', 1)
	}
	for (const remainingPlayer of [outsider, remainingOpponent]) {
		assert.equal(remainingPlayer.isInMatch, true)
		assertNoEnvelopeByAction(remainingPlayer, 'win')
		assertNoEnvelopeByAction(remainingPlayer, 'lose')
	}
})

test('handleTeamCoopBlindPlayHand ignores duplicate resolved-team submissions', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	lobby.teamState.addResolvedCoopTeam(1)
	sender.coopBlindActive = true
	target.coopBlindActive = true
	clearSent(sender, target)

	assert.equal(handleTeamCoopBlindPlayHand('100', sender), true)

	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})
