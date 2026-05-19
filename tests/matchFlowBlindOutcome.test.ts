import assert from 'node:assert/strict'
import test from 'node:test'
import { InsaneInt } from '../src/InsaneInt.js'
import { attachFreshClientToLobby } from '../src/lobbyClientAttachment.js'
import { DEFAULT_HANDS_PER_ROUND } from '../src/constants.js'
import { readyBlindAction, unreadyBlindAction } from '../src/blindReadyHandlers.js'
import { tryResolveActiveBlind } from '../src/blindOutcome.js'
import { playHandAction } from '../src/blindFlowHandlers.js'
import {
	expireLobbyAnteTimer,
	failRoundAction,
	failTimerAction,
} from '../src/roundFailureHandlers.js'
import {
	newRoundAction,
	setFurthestBlindAction,
	setLocationAction,
	skipAction,
} from '../src/matchStateHandlers.js'
import {
	readySkipBlindAction,
	unreadySkipBlindAction,
} from '../src/teamBlindSkipHandlers.js'
import {
	assertEnvelopeCountByAction,
	assertNoEnvelopeByAction,
	assertSinglePayloadIncludes,
	assertSystemError,
	clearSent,
	createRecordedClient,
	createLobbyMatch,
	getEnvelopesByAction,
	getLatestSnapshotPlayerPayload,
	setTeamLivesForTest,
} from './helpers.js'

test('readyBlindAction starts PvP blind only after matching ready state and resets players for the blind', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	lobby.options.timer_base_seconds = 90
	lobby.anteTimer.setRunning(12)
	clearSent(sender, target)

	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp' }, sender)
	assert.equal(sender.isReady, true)
	assert.equal(sender.firstReady, true)
	assertEnvelopeCountByAction(sender, 'speedrun', 1)
	assertNoEnvelopeByAction(sender, 'startBlind')

	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp' }, target)

	for (const player of [sender, target]) {
		assert.equal(player.isReady, false)
		assert.equal(player.readyBlindRow, null)
		assert.equal(player.readyBlindKind, null)
		assert.equal(player.handsLeft, DEFAULT_HANDS_PER_ROUND)
		assert.equal(player.coopBlindActive, false)
		assertEnvelopeCountByAction(player, 'startBlind', 1)
	}
	assert.equal(lobby.anteTimer.started, false)
	assert.equal(lobby.anteTimer.lockedForAnte, false)
	assert.equal(lobby.anteTimer.time, 90)
})

test('readyBlindAction starts PvP blind with client-reported hand counts', () => {
	const { sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false

	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp', handsLeft: 6 }, sender)
	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp', handsLeft: 8.9 }, target)

	assert.equal(sender.handsLeft, 6)
	assert.equal(target.handsLeft, 8)
	assert.equal(sender.readyBlindHandsLeft, null)
	assert.equal(target.readyBlindHandsLeft, null)
	assertEnvelopeCountByAction(sender, 'startBlind', 1)
	assertEnvelopeCountByAction(target, 'startBlind', 1)
	assertSinglePayloadIncludes(sender, 'enemyInfo', {
		playerId: target.id,
		handsLeft: 8,
		score: '0',
	})
	assertSinglePayloadIncludes(target, 'enemyInfo', {
		playerId: sender.id,
		handsLeft: 6,
		score: '0',
	})
})

test('readyBlindAction starts a solo team normal blind without waiting for other teams or touching timer lives', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	const thirdTeamPlayer = createRecordedClient()
	attachFreshClientToLobby(lobby, thirdTeamPlayer)
	thirdTeamPlayer.isInMatch = true

	sender.team = 1
	target.team = 2
	outsider.team = 2
	thirdTeamPlayer.team = 3
	setTeamLivesForTest(lobby, 1, 4)
	setTeamLivesForTest(lobby, 2, 4)
	setTeamLivesForTest(lobby, 3, 4)
	clearSent(sender, target, outsider, thirdTeamPlayer)

	readyBlindAction({ blindRow: 'Small', blindKind: 'small' }, sender)

	assert.equal(sender.isReady, false)
	assert.equal(sender.readyBlindRow, null)
	assert.equal(sender.readyBlindKind, null)
	assert.equal(sender.coopBlindActive, true)
	assert.equal(sender.activeBlindStarted, true)
	assertEnvelopeCountByAction(sender, 'startBlind', 1)

	for (const otherTeamPlayer of [target, outsider, thirdTeamPlayer]) {
		assert.equal(otherTeamPlayer.isReady, false)
		assert.equal(otherTeamPlayer.coopBlindActive, false)
		assertNoEnvelopeByAction(otherTeamPlayer, 'startBlind')
		assertNoEnvelopeByAction(otherTeamPlayer, 'playerInfo')
	}
	assert.equal(lobby.teamState.getLives(1), 4)
	assert.equal(lobby.teamState.getLives(2), 4)
	assert.equal(lobby.teamState.getLives(3), 4)
	assert.equal(lobby.anteTimer.started, false)
	assert.equal(lobby.anteTimer.controllerId, null)
})

test('readyBlindAction clears stale team life blockers before a team PvP blind starts', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	const remainingOpponent = createRecordedClient()
	attachFreshClientToLobby(lobby, remainingOpponent)
	remainingOpponent.isInMatch = true
	remainingOpponent.team = 3
	lobby.teamState.setLives(1, 1)
	lobby.teamState.setLives(2, 2)
	lobby.teamState.setLives(3, 2)
	lobby.teamState.addLifeBlocker(1)
	lobby.teamState.addResolvedCoopTeam(1)
	clearSent(sender, target, outsider, remainingOpponent)

	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp' }, sender)
	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp' }, target)
	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp' }, outsider)
	readyBlindAction({ blindRow: 'Boss', blindKind: 'pvp' }, remainingOpponent)

	assert.equal(lobby.teamState.hasLifeBlocker(1), false)
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), false)
	for (const player of [sender, target, outsider, remainingOpponent]) {
		assertEnvelopeCountByAction(player, 'startBlind', 1)
		player.handsLeft = 0
	}
	sender.score = InsaneInt.fromString('10')
	target.score = InsaneInt.fromString('0')
	outsider.score = InsaneInt.fromString('100')
	remainingOpponent.score = InsaneInt.fromString('50')
	clearSent(sender, target, outsider, remainingOpponent)

	assert.equal(tryResolveActiveBlind(lobby), true)

	assert.equal(lobby.isInGame, true)
	assert.equal(lobby.teamState.getLives(1), 0)
	assert.equal(lobby.teamState.getLives(2), 2)
	assert.equal(lobby.teamState.getLives(3), 1)
	assert.equal(sender.isInMatch, false)
	assert.equal(target.isInMatch, false)
	assert.equal(outsider.isInMatch, true)
	assert.equal(remainingOpponent.isInMatch, true)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertEnvelopeCountByAction(target, 'lose', 1)
	assertNoEnvelopeByAction(outsider, 'win')
	assertNoEnvelopeByAction(remainingOpponent, 'win')
})

test('readyBlindAction rejects invalid row/kind combinations and unready clears pending state', () => {
	const { sender } = createLobbyMatch('1v1', true)

	readyBlindAction({ blindRow: 'Boss', blindKind: 'small' }, sender)
	assert.equal(sender.isReady, false)
	assert.equal(sender.readyBlindRow, null)
	assertSinglePayloadIncludes(sender, 'error', {
		message: 'Invalid blind ready target.',
	})

	sender.isReady = true
	sender.readyBlindRow = 'Small'
	sender.readyBlindKind = 'small'
	sender.readyBlindHandsLeft = 9
	unreadyBlindAction(sender)

	assert.equal(sender.isReady, false)
	assert.equal(sender.readyBlindRow, null)
	assert.equal(sender.readyBlindKind, null)
	assert.equal(sender.readyBlindHandsLeft, null)
})

test('readySkipBlindAction requires team consensus and sends skip only to active teammates', () => {
	const { sender, target, outsider } = createLobbyMatch('teams', true)
	clearSent(sender, target, outsider)

	readySkipBlindAction({ blindRow: 'Small' }, sender)
	assert.equal(sender.skipReadyBlindRow, 'Small')
	assertNoEnvelopeByAction(sender, 'teamSkipBlind')

	readySkipBlindAction({ blindRow: 'Small' }, target)

	for (const teammate of [sender, target]) {
		assert.equal(teammate.skipReadyBlindRow, null)
		assertSinglePayloadIncludes(teammate, 'skipBlind', { blindRow: 'Small' })
	}
	assertNoEnvelopeByAction(outsider, 'teamSkipBlind')
})

test('readySkipBlindAction ignores invalid contexts and unready clears skip state', () => {
	const { lobby, sender } = createLobbyMatch('teams', true)

	readySkipBlindAction({ blindRow: 'Boss' as never }, sender)
	assert.equal(sender.skipReadyBlindRow, null)

	readySkipBlindAction({ blindRow: 'Big' }, sender)
	assert.equal(sender.skipReadyBlindRow, 'Big')

	unreadySkipBlindAction(sender)
	assert.equal(sender.skipReadyBlindRow, null)

	lobby.lobbyType = 'ffa'
	readySkipBlindAction({ blindRow: 'Small' }, sender)
	assert.equal(sender.skipReadyBlindRow, null)
})

test('playHandAction updates score and resolves PvP blind winners without ending the match early', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	target.score = InsaneInt.fromString('5')
	target.handsLeft = 0
	clearSent(sender, target)

	playHandAction({ score: '10', handsLeft: 0 }, sender)

	assert.equal(sender.score.toString(), '10')
	assert.equal(sender.handsLeft, 0)
	assert.equal(target.lives, 3)
	assert.equal(lobby.isInGame, true)
	assertSinglePayloadIncludes(target, 'playerInfo', {
		lives: 3,
		lifeLossReason: 'pvp_result',
		previousLives: 4,
	})
	assert.ok(
		getEnvelopesByAction(target, 'enemyInfo').some(
			(envelope) => envelope.payload.playerId === sender.id,
		),
	)
	assertSinglePayloadIncludes(sender, 'endPvp', { lost: false })
	assertSinglePayloadIncludes(target, 'endPvp', { lost: true })
})

test('playHandAction clamps reported hands left before storing match state', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	target.handsLeft = 1
	target.score = InsaneInt.fromString('1')
	clearSent(sender, target)

	playHandAction({ score: '10', handsLeft: -3 }, sender)

	assert.equal(lobby.isInGame, true)
	assert.equal(sender.handsLeft, 0)
	assertSinglePayloadIncludes(target, 'enemyInfo', {
		playerId: sender.id,
		handsLeft: 0,
	})
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})

test('playHandAction preserves modded score notation in state and broadcasts', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	target.handsLeft = 2
	target.score = InsaneInt.fromString('e1e30')
	clearSent(sender, target)

	playHandAction({ score: 'e1e20', handsLeft: 1 }, sender)

	assert.equal(lobby.isInGame, true)
	assert.equal(sender.score.toString(), 'e1e20')
	assert.equal(sender.handsLeft, 1)
	assertSinglePayloadIncludes(target, 'enemyInfo', {
		playerId: sender.id,
		score: 'e1e20',
		handsLeft: 1,
	})
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})

test('playHandAction cannot resolve lives before players are started into a blind', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	const secondOpponent = createRecordedClient()
	const thirdTeamPlayer = createRecordedClient()
	attachFreshClientToLobby(lobby, secondOpponent)
	attachFreshClientToLobby(lobby, thirdTeamPlayer)

	sender.team = 1
	target.team = 2
	outsider.team = 2
	secondOpponent.team = 3
	thirdTeamPlayer.team = 3

	for (const player of [
		sender,
		target,
		outsider,
		secondOpponent,
		thirdTeamPlayer,
	]) {
		player.isInMatch = true
		player.activeBlindStarted = false
		player.handsLeft = 0
	}
	for (const teamId of [1, 2, 3]) {
		setTeamLivesForTest(lobby, teamId, 4)
	}
	clearSent(sender, target, outsider, secondOpponent, thirdTeamPlayer)

	playHandAction({ score: '100', handsLeft: 3 }, sender)

	assert.equal(sender.score.toString(), '100')
	assert.equal(sender.handsLeft, 3)
	assert.equal(lobby.teamState.getLives(1), 4)
	assert.equal(lobby.teamState.getLives(2), 4)
	assert.equal(lobby.teamState.getLives(3), 4)
	for (const player of [
		sender,
		target,
		outsider,
		secondOpponent,
		thirdTeamPlayer,
	]) {
		assertNoEnvelopeByAction(player, 'endPvp')
		assertNoEnvelopeByAction(player, 'lose')
		assertNoEnvelopeByAction(player, 'win')
	}
})

test('playHandAction rejects malformed score notation without mutating match state', () => {
	const { sender, target } = createLobbyMatch('1v1', true)
	sender.score = InsaneInt.fromString('25')
	sender.handsLeft = 2
	clearSent(sender, target)

	playHandAction({ score: 'not-a-score', handsLeft: 0 }, sender)

	assert.equal(sender.score.toString(), '25')
	assert.equal(sender.handsLeft, 2)
	assertSystemError(sender, /invalid score/i)
	assertNoEnvelopeByAction(target, 'enemyInfo')
})

test('playHandAction rejects blank score strings without mutating match state', () => {
	const { sender, target } = createLobbyMatch('1v1', true)
	sender.score = InsaneInt.fromString('25')
	sender.handsLeft = 2
	clearSent(sender, target)

	playHandAction({ score: '   ', handsLeft: 0 }, sender)

	assert.equal(sender.score.toString(), '25')
	assert.equal(sender.handsLeft, 2)
	assertSystemError(sender, /invalid score/i)
	assertNoEnvelopeByAction(target, 'enemyInfo')
})

test('playHandAction rejects malformed blind targets before mutating team coop state', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	sender.coopBlindActive = true
	target.coopBlindActive = true
	sender.score = InsaneInt.fromString('25')
	sender.handsLeft = 2
	target.handsLeft = 0
	clearSent(sender, target)

	playHandAction({ score: '20', handsLeft: 0, blindTarget: '   ' }, sender)

	assert.equal(sender.score.toString(), '25')
	assert.equal(sender.handsLeft, 2)
	assert.equal(lobby.teamState.getBlindTarget(1), undefined)
	assert.equal(lobby.teamState.hasResolvedCoopTeam(1), false)
	assert.equal(sender.coopBlindActive, true)
	assert.equal(target.coopBlindActive, true)
	assertSystemError(sender, /invalid blind target/i)
	assertNoEnvelopeByAction(target, 'enemyInfo')
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertNoEnvelopeByAction(target, 'endPvp')
})

test('playHandAction reports stale hand submissions outside an active match clearly', () => {
	const client = createRecordedClient()

	playHandAction({ score: '10', handsLeft: 0 }, client)

	assertSystemError(client, /not in an active match/i)
})

test('playHandAction broadcasts the final winning score before the match ends', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	sender.lives = 1
	target.lives = 1
	target.score = InsaneInt.fromString('5')
	target.handsLeft = 0
	clearSent(sender, target)

	playHandAction({ score: '50', handsLeft: 0 }, sender)

	assert.equal(lobby.isInGame, false)
	assertEnvelopeCountByAction(sender, 'win', 1)
	assertEnvelopeCountByAction(target, 'lose', 1)
	const scoreUpdateIndex = target.sentEnvelopes.findIndex(
		(envelope) =>
			envelope.action === 'enemyInfo' &&
			envelope.payload.playerId === sender.id &&
			envelope.payload.score === '50' &&
			envelope.payload.handsLeft === 0,
	)
	const loseIndex = target.sentEnvelopes.findIndex(
		(envelope) => envelope.action === 'lose',
	)
	assert.ok(scoreUpdateIndex >= 0)
	assert.ok(loseIndex >= 0)
	assert.ok(scoreUpdateIndex < loseIndex)
})

test('playHandAction broadcasts an eliminated FFA player score before survivors leave PvP', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('ffa', true)
	sender.lives = 1
	target.lives = 2
	outsider.lives = 2
	target.score = InsaneInt.fromString('100')
	target.handsLeft = 0
	outsider.score = InsaneInt.fromString('50')
	outsider.handsLeft = 0
	clearSent(sender, target, outsider)

	playHandAction({ score: '10', handsLeft: 0 }, sender)

	assert.equal(lobby.isInGame, true)
	assert.equal(sender.isInMatch, false)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertSinglePayloadIncludes(target, 'endPvp', { lost: false })
	const scoreUpdateIndex = target.sentEnvelopes.findIndex(
		(envelope) =>
			envelope.action === 'enemyInfo' &&
			envelope.payload.playerId === sender.id &&
			envelope.payload.score === '10' &&
			envelope.payload.handsLeft === 0,
	)
	const endPvpIndex = target.sentEnvelopes.findIndex(
		(envelope) => envelope.action === 'endPvp',
	)
	assert.ok(scoreUpdateIndex >= 0)
	assert.ok(endPvpIndex >= 0)
	assert.ok(scoreUpdateIndex < endPvpIndex)
})

test('playHandAction broadcasts the final team score before team match win/loss', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	setTeamLivesForTest(lobby, 1, 1)
	setTeamLivesForTest(lobby, 2, 1)
	target.score = InsaneInt.fromString('0')
	target.handsLeft = 0
	outsider.score = InsaneInt.fromString('10')
	outsider.handsLeft = 0
	clearSent(sender, target, outsider)

	playHandAction({ score: '100', handsLeft: 0 }, sender)

	assert.equal(lobby.isInGame, false)
	assertEnvelopeCountByAction(sender, 'win', 1)
	assertEnvelopeCountByAction(target, 'win', 1)
	assertEnvelopeCountByAction(outsider, 'lose', 1)
	const scoreUpdateIndex = outsider.sentEnvelopes.findIndex(
		(envelope) =>
			envelope.action === 'enemyInfo' &&
			envelope.payload.playerId === sender.id &&
			envelope.payload.score === '100' &&
			envelope.payload.handsLeft === 0,
	)
	const loseIndex = outsider.sentEnvelopes.findIndex(
		(envelope) => envelope.action === 'lose',
	)
	assert.ok(scoreUpdateIndex >= 0)
	assert.ok(loseIndex >= 0)
	assert.ok(scoreUpdateIndex < loseIndex)
})

test('tryResolveActiveBlind finalizes the match when a PvP result leaves one player alive', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	sender.lives = 1
	target.lives = 1
	sender.score = InsaneInt.fromString('20')
	target.score = InsaneInt.fromString('5')
	sender.handsLeft = 0
	target.handsLeft = 0

	assert.equal(tryResolveActiveBlind(lobby), true)

	assert.equal(lobby.isInGame, false)
	assert.equal(sender.isInMatch, false)
	assert.equal(target.isInMatch, false)
	assertEnvelopeCountByAction(sender, 'win', 1)
	assertEnvelopeCountByAction(target, 'lose', 1)
})

test('tryResolveActiveBlind removes eliminated FFA players while the remaining players continue', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('ffa', true)
	sender.lives = 1
	target.lives = 2
	outsider.lives = 2
	sender.score = InsaneInt.fromString('10')
	target.score = InsaneInt.fromString('100')
	outsider.score = InsaneInt.fromString('50')
	for (const player of [sender, target, outsider]) {
		player.handsLeft = 0
		clearSent(player)
	}

	assert.equal(tryResolveActiveBlind(lobby), true)

	assert.equal(lobby.isInGame, true)
	assert.equal(sender.lives, 0)
	assert.equal(sender.isInMatch, false)
	assert.equal(target.isInMatch, true)
	assert.equal(outsider.isInMatch, true)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertNoEnvelopeByAction(sender, 'endPvp')
	assertSinglePayloadIncludes(target, 'endPvp', { lost: false })
	assertSinglePayloadIncludes(outsider, 'endPvp', { lost: true })
	const eliminatedSnapshot = getLatestSnapshotPlayerPayload(target, sender.id)
	assert.equal(eliminatedSnapshot.isInMatch, false)
})

test('tryResolveActiveBlind removes eliminated teams after team PvP while remaining teams continue', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	const remainingOpponent = createRecordedClient()
	attachFreshClientToLobby(lobby, remainingOpponent)
	remainingOpponent.isInMatch = true
	remainingOpponent.team = 3
	lobby.teamState.setLives(1, 1)
	lobby.teamState.setLives(2, 2)
	lobby.teamState.setLives(3, 2)

	sender.score = InsaneInt.fromString('10')
	target.score = InsaneInt.fromString('0')
	outsider.score = InsaneInt.fromString('100')
	remainingOpponent.score = InsaneInt.fromString('50')
	for (const player of [sender, target, outsider, remainingOpponent]) {
		player.handsLeft = 0
		clearSent(player)
	}

	assert.equal(tryResolveActiveBlind(lobby), true)

	assert.equal(lobby.isInGame, true)
	assert.equal(lobby.teamState.getLives(1), 0)
	assert.equal(lobby.teamState.getLives(2), 2)
	assert.equal(lobby.teamState.getLives(3), 1)
	for (const eliminatedTeammate of [sender, target]) {
		assert.equal(eliminatedTeammate.isInMatch, false)
		assertEnvelopeCountByAction(eliminatedTeammate, 'lose', 1)
		assertNoEnvelopeByAction(eliminatedTeammate, 'endPvp')
	}
	assert.equal(outsider.isInMatch, true)
	assert.equal(remainingOpponent.isInMatch, true)
	assertSinglePayloadIncludes(outsider, 'endPvp', { lost: false })
	assertSinglePayloadIncludes(remainingOpponent, 'endPvp', { lost: true })
	const eliminatedSnapshot = getLatestSnapshotPlayerPayload(outsider, sender.id)
	assert.equal(eliminatedSnapshot.isInMatch, false)
})

test('failRoundAction uses the life blocker and newRoundAction reopens the next loss', () => {
	const { sender } = createLobbyMatch('1v1', true)
	sender.lives = 4

	failRoundAction(sender)
	failRoundAction(sender)
	assert.equal(sender.lives, 3)
	assert.equal(sender.livesBlocker, true)

	newRoundAction(sender)
	assert.equal(sender.livesBlocker, false)

	failRoundAction(sender)
	assert.equal(sender.lives, 2)
})

test('server ante timer expiry uses the life blocker and newRoundAction reopens the next timeout', () => {
	const { lobby, sender, target } = createLobbyMatch('1v1', true)
	sender.lives = 4
	target.isReady = true
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	assert.equal(sender.lives, 3)
	assert.equal(sender.livesBlocker, true)

	newRoundAction(sender)
	assert.equal(sender.livesBlocker, false)

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	assert.equal(sender.lives, 2)
})

test('server ante timer expiry uses the team life blocker and newRoundAction reopens the next team timeout', () => {
	const { lobby, sender, outsider } = createLobbyMatch('teams', true)
	setTeamLivesForTest(lobby, 1, 4)
	outsider.isReady = true
	outsider.readyBlindRow = 'Boss'
	outsider.readyBlindKind = 'pvp'

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	assert.equal(lobby.teamState.getLives(1), 3)

	newRoundAction(sender)

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	assert.equal(lobby.teamState.getLives(1), 2)
})

test('server ante timer expiry costs unready solo players lives and can finish the match', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	sender.lives = 1
	target.lives = 2

	target.isReady = true
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'
	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)

	assert.equal(sender.lives, 0)
	assert.equal(lobby.isInGame, false)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertEnvelopeCountByAction(target, 'win', 1)
})

test('server ante timer expiry never stores negative lives for an active zero-life player', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	sender.lives = 0
	target.lives = 2
	clearSent(sender, target)

	target.isReady = true
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'
	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)

	assert.equal(sender.lives, 0)
	assert.equal(lobby.isInGame, false)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertEnvelopeCountByAction(target, 'win', 1)
})

test('server ante timer expiry removes eliminated FFA players without ending the match while others remain', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('ffa', true)
	sender.lives = 1
	target.lives = 2
	outsider.lives = 2
	clearSent(sender, target, outsider)

	target.isReady = true
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'
	outsider.isReady = true
	outsider.readyBlindRow = 'Boss'
	outsider.readyBlindKind = 'pvp'
	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)

	assert.equal(lobby.isInGame, true)
	assert.equal(sender.lives, 0)
	assert.equal(sender.isInMatch, false)
	assert.equal(target.isInMatch, true)
	assert.equal(outsider.isInMatch, true)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertNoEnvelopeByAction(target, 'win')
	assertNoEnvelopeByAction(outsider, 'win')
	const eliminatedSnapshot = getLatestSnapshotPlayerPayload(target, sender.id)
	assert.equal(eliminatedSnapshot.isInMatch, false)
})

test('server ante timer expiry removes an eliminated team without ending the match while other teams remain', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	const remainingOpponent = createRecordedClient()
	attachFreshClientToLobby(lobby, remainingOpponent)
	remainingOpponent.isInMatch = true
	remainingOpponent.team = 3
	setTeamLivesForTest(lobby, 1, 1)
	setTeamLivesForTest(lobby, 2, 2)
	setTeamLivesForTest(lobby, 3, 2)
	clearSent(sender, target, outsider, remainingOpponent)

	outsider.isReady = true
	outsider.readyBlindRow = 'Boss'
	outsider.readyBlindKind = 'pvp'
	remainingOpponent.isReady = true
	remainingOpponent.readyBlindRow = 'Boss'
	remainingOpponent.readyBlindKind = 'pvp'
	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)

	assert.equal(lobby.isInGame, true)
	assert.equal(lobby.teamState.getLives(1), 0)
	for (const eliminatedTeammate of [sender, target]) {
		assert.equal(eliminatedTeammate.isInMatch, false)
		assertEnvelopeCountByAction(eliminatedTeammate, 'lose', 1)
	}
	for (const remainingPlayer of [outsider, remainingOpponent]) {
		assert.equal(remainingPlayer.isInMatch, true)
		assertNoEnvelopeByAction(remainingPlayer, 'win')
		assertNoEnvelopeByAction(remainingPlayer, 'lose')
	}
	const eliminatedSnapshot = getLatestSnapshotPlayerPayload(outsider, sender.id)
	assert.equal(eliminatedSnapshot.isInMatch, false)
})

test('failRoundAction removes an eliminated team when round-loss death is enabled', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	const remainingOpponent = createRecordedClient()
	attachFreshClientToLobby(lobby, remainingOpponent)
	remainingOpponent.isInMatch = true
	remainingOpponent.team = 3
	lobby.options.death_on_round_loss = true
	setTeamLivesForTest(lobby, 1, 1)
	setTeamLivesForTest(lobby, 2, 2)
	setTeamLivesForTest(lobby, 3, 2)
	clearSent(sender, target, outsider, remainingOpponent)

	failRoundAction(sender)

	assert.equal(lobby.isInGame, true)
	assert.equal(lobby.teamState.getLives(1), 0)
	assert.equal(sender.isInMatch, false)
	assert.equal(target.isInMatch, false)
	assert.equal(outsider.isInMatch, true)
	assert.equal(remainingOpponent.isInMatch, true)
	assertEnvelopeCountByAction(sender, 'lose', 1)
	assertEnvelopeCountByAction(target, 'lose', 1)
	assertNoEnvelopeByAction(outsider, 'win')
	assertNoEnvelopeByAction(remainingOpponent, 'win')
	const eliminatedSnapshot = getLatestSnapshotPlayerPayload(remainingOpponent, target.id)
	assert.equal(eliminatedSnapshot.isInMatch, false)
})

test('server ante timer expiry ignores players already ready for the PvP blind', () => {
	const { lobby, sender } = createLobbyMatch('1v1', true)
	sender.lives = 3
	sender.isReady = true
	sender.readyBlindRow = 'Boss'
	sender.readyBlindKind = 'pvp'

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)

	assert.equal(sender.lives, 3)
	assert.equal(sender.livesBlocker, false)
})

test('server ante timer expiry ignores team players already ready for the PvP blind', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	setTeamLivesForTest(lobby, 1, 3)
	sender.isReady = true
	sender.readyBlindRow = 'Boss'
	sender.readyBlindKind = 'pvp'
	target.isReady = true
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)

	assert.equal(lobby.teamState.getLives(1), 3)
	assert.equal(lobby.teamState.hasLifeBlocker(1), false)
})

test('client failTimerAction cannot cost lives without a server-expired timer', () => {
	const staleReadyState = createLobbyMatch('1v1', true).sender
	staleReadyState.lives = 3
	staleReadyState.readyBlindRow = 'Boss'
	staleReadyState.readyBlindKind = 'pvp'

	failTimerAction(staleReadyState)
	assert.equal(staleReadyState.lives, 3)

	const nonPvpReadyState = createLobbyMatch('1v1', true).sender
	nonPvpReadyState.lives = 3
	nonPvpReadyState.isReady = true
	nonPvpReadyState.readyBlindRow = 'Boss'
	nonPvpReadyState.readyBlindKind = 'boss'

	failTimerAction(nonPvpReadyState)
	assert.equal(nonPvpReadyState.lives, 3)
})

test('client failTimerAction remains scoped to Speedlatro ruleset timeouts', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('1v1', true)
	outsider.isInMatch = false
	lobby.options.ruleset = 'ruleset_mp_speedlatro'
	sender.lives = 3
	target.lives = 3

	failTimerAction(sender)

	assert.equal(sender.lives, 2)
	assert.equal(target.lives, 3)
	assert.equal(lobby.isInGame, true)
	assertSinglePayloadIncludes(sender, 'playerInfo', {
		lives: 2,
		lifeLossReason: 'speedlatro_client_timeout',
		previousLives: 3,
	})
})

test('team Speedlatro timeout reports a Speedlatro life-loss reason', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', true)
	lobby.options.ruleset = 'ruleset_mp_speedlatro'
	sender.team = 1
	target.team = 1
	setTeamLivesForTest(lobby, 1, 3)
	clearSent(sender, target)

	failTimerAction(sender)

	assert.equal(lobby.teamState.getLives(1), 2)
	assertSinglePayloadIncludes(sender, 'playerInfo', {
		lives: 2,
		lifeLossReason: 'speedlatro_client_timeout',
		previousLives: 3,
		team: 1,
	})
	assertSinglePayloadIncludes(target, 'playerInfo', {
		lives: 2,
		lifeLossReason: 'speedlatro_client_timeout',
		previousLives: 3,
		team: 1,
	})
})

test('server ante timer forgiveness is consumed before life loss', () => {
	const { lobby, sender, target } = createLobbyMatch('1v1', true)
	lobby.options.timer_forgiveness = 1
	sender.lives = 3
	target.isReady = true
	target.readyBlindRow = 'Boss'
	target.readyBlindKind = 'pvp'

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	assert.equal(sender.lives, 3)
	assert.equal(sender.livesBlocker, false)

	lobby.anteTimer.setRunning(0)
	expireLobbyAnteTimer(lobby)
	assert.equal(sender.lives, 2)
	assert.equal(sender.livesBlocker, true)
})

test('setLocation, skip, and survival furthest-blind updates mutate only active match clients', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('ffa', true)
	lobby.gameMode = 'survival'
	target.lives = 0
	outsider.lives = 0
	target.furthestBlind = 1
	outsider.furthestBlind = 2
	clearSent(sender)

	setLocationAction({ location: 'loc_shop' }, sender)
	skipAction({ skips: 2 }, sender)
	setFurthestBlindAction({ furthestBlind: 3 }, sender)

	assert.equal(sender.location, 'loc_shop')
	assert.equal(sender.skips, 2)
	assert.equal(sender.furthestBlind, 3)
	assert.equal(lobby.isInGame, false)
	assertEnvelopeCountByAction(sender, 'win', 1)
})

test('setFurthestBlindAction preserves negative modded blind progress', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('ffa', true)
	lobby.gameMode = 'survival'
	target.lives = 0
	outsider.lives = 0
	target.furthestBlind = 0
	outsider.furthestBlind = -32
	clearSent(sender)

	setFurthestBlindAction({ furthestBlind: -39.8 }, sender)
	assert.equal(sender.furthestBlind, -39)
	assert.equal(lobby.isInGame, true)

	setFurthestBlindAction({ furthestBlind: -41 }, sender)
	assert.equal(sender.furthestBlind, -39)
	assert.equal(lobby.isInGame, true)

	setFurthestBlindAction({ furthestBlind: -31 }, sender)
	assert.equal(sender.furthestBlind, -31)
	assert.equal(lobby.isInGame, false)
	assertEnvelopeCountByAction(sender, 'win', 1)
})

test('skipAction clamps negative reported skip counts before broadcasting state', () => {
	const { sender, target } = createLobbyMatch('1v1', true)
	sender.skips = 4
	clearSent(sender, target)

	skipAction({ skips: -2 }, sender)

	assert.equal(sender.skips, 0)
	assertSinglePayloadIncludes(target, 'enemyInfo', {
		playerId: sender.id,
		skips: 0,
	})
})
