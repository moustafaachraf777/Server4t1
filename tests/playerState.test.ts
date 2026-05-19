import assert from 'node:assert/strict'
import test from 'node:test'
import { InsaneInt } from '../src/InsaneInt.js'
import { DEFAULT_HANDS_PER_ROUND } from '../src/constants.js'
import {
	clearPlayerMatchParticipation,
	clearPlayerMatchRunStateForLobbyReturn,
	normalizeStartedBlindHandsLeft,
	preparePlayerForFreshLobbyAttachment,
	preparePlayerForMatchStart,
	preparePlayerForStartedBlind,
} from '../src/playerState.js'
import { createRecordedClient } from './helpers.js'

const dirtyMatchState = () => {
	const player = createRecordedClient()
	player.isInMatch = true
	player.score = InsaneInt.fromString('12345')
	player.handsLeft = 7
	player.ante = -2
	player.skips = 3
	player.money = 99
	player.furthestBlind = 8
	player.lives = 4
	player.livesBlocker = true
	player.location = 'loc_shop'
	player.isReady = true
	player.firstReady = true
	player.coopBlindActive = true
	player.activeBlindStarted = true
	player.readyBlindRow = 'Boss'
	player.readyBlindKind = 'pvp'
	player.readyBlindHandsLeft = 6
	player.skipReadyBlindRow = 'Small'
	player.isOwner = true
	player.isReadyLobby = true
	player.isTeamLocked = true
	player.team = 2
	return player
}

test('preparePlayerForMatchStart resets match run state while preserving lobby identity', () => {
	const player = dirtyMatchState()

	preparePlayerForMatchStart(player)

	assert.equal(player.isInMatch, true)
	assert.equal(player.score.toString(), '0')
	assert.equal(player.handsLeft, 0)
	assert.equal(player.ante, 1)
	assert.equal(player.skips, 0)
	assert.equal(player.money, 0)
	assert.equal(player.furthestBlind, 0)
	assert.equal(player.livesBlocker, false)
	assert.equal(player.location, 'loc_selecting')
	assert.equal(player.isReady, false)
	assert.equal(player.firstReady, false)
	assert.equal(player.coopBlindActive, false)
	assert.equal(player.activeBlindStarted, false)
	assert.equal(player.readyBlindRow, null)
	assert.equal(player.readyBlindKind, null)
	assert.equal(player.readyBlindHandsLeft, null)
	assert.equal(player.skipReadyBlindRow, null)
	assert.equal(player.isOwner, true)
	assert.equal(player.isReadyLobby, true)
	assert.equal(player.isTeamLocked, true)
	assert.equal(player.team, 2)
})

test('clearPlayerMatchParticipation clears only match participation and ready state', () => {
	const player = dirtyMatchState()

	clearPlayerMatchParticipation(player)

	assert.equal(player.isInMatch, false)
	assert.equal(player.livesBlocker, false)
	assert.equal(player.isReady, false)
	assert.equal(player.firstReady, false)
	assert.equal(player.coopBlindActive, false)
	assert.equal(player.activeBlindStarted, false)
	assert.equal(player.readyBlindRow, null)
	assert.equal(player.readyBlindKind, null)
	assert.equal(player.readyBlindHandsLeft, null)
	assert.equal(player.skipReadyBlindRow, null)
	assert.equal(player.score.toString(), '12345')
	assert.equal(player.handsLeft, 7)
	assert.equal(player.lives, 4)
	assert.equal(player.money, 99)
	assert.equal(player.location, 'loc_shop')
})

test('clearPlayerMatchRunStateForLobbyReturn clears run values after leaving a match', () => {
	const player = dirtyMatchState()

	clearPlayerMatchRunStateForLobbyReturn(player)

	assert.equal(player.isInMatch, false)
	assert.equal(player.score.toString(), '0')
	assert.equal(player.handsLeft, 0)
	assert.equal(player.lives, 0)
	assert.equal(player.isReady, false)
	assert.equal(player.firstReady, false)
	assert.equal(player.coopBlindActive, false)
	assert.equal(player.activeBlindStarted, false)
	assert.equal(player.readyBlindRow, null)
	assert.equal(player.readyBlindKind, null)
	assert.equal(player.readyBlindHandsLeft, null)
	assert.equal(player.skipReadyBlindRow, null)
})

test('preparePlayerForFreshLobbyAttachment resets stale state and assigns lobby role fields', () => {
	const player = dirtyMatchState()

	preparePlayerForFreshLobbyAttachment(player, {
		isOwner: false,
		lobbyType: 'ffa',
	})

	assert.equal(player.isInMatch, false)
	assert.equal(player.score.toString(), '0')
	assert.equal(player.handsLeft, DEFAULT_HANDS_PER_ROUND)
	assert.equal(player.lives, 0)
	assert.equal(player.ante, 1)
	assert.equal(player.skips, 0)
	assert.equal(player.furthestBlind, 0)
	assert.equal(player.money, 0)
	assert.equal(player.location, 'loc_selecting')
	assert.equal(player.isOwner, false)
	assert.equal(player.isReadyLobby, false)
	assert.equal(player.isTeamLocked, false)
	assert.equal(player.team, null)
	assert.equal(player.activeBlindStarted, false)
})

test('preparePlayerForStartedBlind resets blind readiness and normalizes reported hands left', () => {
	const player = dirtyMatchState()

	preparePlayerForStartedBlind(player, true, '3.9')

	assert.equal(player.score.toString(), '0')
	assert.equal(player.handsLeft, 3)
	assert.equal(player.coopBlindActive, true)
	assert.equal(player.activeBlindStarted, true)
	assert.equal(player.isReady, false)
	assert.equal(player.readyBlindRow, null)
	assert.equal(player.readyBlindKind, null)
	assert.equal(player.readyBlindHandsLeft, null)
	assert.equal(player.skipReadyBlindRow, null)
})

test('normalizeStartedBlindHandsLeft accepts only finite non-negative whole counts', () => {
	assert.equal(normalizeStartedBlindHandsLeft(4), 4)
	assert.equal(normalizeStartedBlindHandsLeft('2.9'), 2)
	assert.equal(normalizeStartedBlindHandsLeft(-2), 0)
	assert.equal(normalizeStartedBlindHandsLeft(Number.POSITIVE_INFINITY), DEFAULT_HANDS_PER_ROUND)
	assert.equal(normalizeStartedBlindHandsLeft('not a number'), DEFAULT_HANDS_PER_ROUND)
})
