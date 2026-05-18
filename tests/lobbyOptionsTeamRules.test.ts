import assert from 'node:assert/strict'
import test from 'node:test'
import {
	lobbyOptionsAction,
	startGameAction,
} from '../src/gameFlowHandlers.js'
import { MAX_GROUP_LOBBY_PLAYERS, MAX_TEAMS } from '../src/constants.js'
import { setLobbyTypeAction } from '../src/lobbyTypeHandlers.js'
import { getLobbyPlayers } from '../src/lobbyRosterState.js'
import { setTeamAction, setTeamLockAction } from '../src/teamHandlers.js'
import {
	assertEnvelopeCountByAction,
	assertHasEnvelopeByAction,
	assertLatestPayloadIncludes,
	assertSystemError,
	clearSent,
	createLobbyMatch,
	getLatestPayloadByAction,
} from './helpers.js'

test('lobbyOptionsAction normalizes host updates, clamps max players, and applies derived gamemode constraints', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', false)
	clearSent(sender, target)

	lobbyOptionsAction(
		{
			options: {
				timer: 'false',
				pvp_start_round: '4',
				stake: 3.8,
				custom_seed: 77,
				max_players: 999,
				gamemode: 'gamemode_mp_survival',
				death_on_round_loss: 'not-a-bool',
				unknown_key: 'ignored',
			},
		},
		sender,
	)

	assert.equal(lobby.gameMode, 'survival')
	assert.equal(lobby.options.timer, false)
	assert.equal(lobby.options.pvp_start_round, 4)
	assert.equal(lobby.options.stake, 3)
	assert.equal(lobby.options.custom_seed, '77')
	assert.equal(lobby.options.max_players, MAX_GROUP_LOBBY_PLAYERS)
	assert.equal(lobby.options.starting_lives, 1)
	assert.equal(lobby.options.disable_live_and_timer_hud, true)
	assert.equal(lobby.options.death_on_round_loss, true)
	assert.equal(lobby.options.unknown_key, undefined)

	const optionsPayload = getLatestPayloadByAction(sender, 'options').options as Record<
		string,
		unknown
	>
	assert.equal(optionsPayload.gamemode, 'gamemode_mp_survival')
	assert.equal(optionsPayload.starting_lives, 1)
	assert.equal(optionsPayload.disable_live_and_timer_hud, true)
	assertEnvelopeCountByAction(target, 'options', 1)
})

test('lobbyOptionsAction rejects non-host and in-game changes without mutating options', () => {
	const { lobby, sender, target } = createLobbyMatch('teams', false)
	const previousStake = lobby.options.stake

	lobbyOptionsAction({ options: { stake: 7 } }, target)

	assert.equal(lobby.options.stake, previousStake)
	assertSystemError(target, /only the host/i)

	lobby.isInGame = true
	lobbyOptionsAction({ options: { stake: 8 } }, sender)

	assert.equal(lobby.options.stake, previousStake)
	assertSystemError(sender, /locked once the match starts/i)
})

test('setTeamAction enforces lobby type, host authority, locks, and team id bounds', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)
	target.isTeamLocked = true
	clearSent(sender, target)

	setTeamAction({ playerId: outsider.id, team: 3 }, target)
	assert.equal(outsider.team, 2)
	assertSystemError(target, /only the host/i)

	setTeamAction({ team: 2 }, target)
	assert.equal(target.team, 1)
	assertSystemError(target, /locked by the host/i)

	setTeamAction({ playerId: target.id, team: 999 }, sender)
	assert.equal(target.team, MAX_TEAMS)
	assertLatestPayloadIncludes(sender, 'playerTeam', {
		playerId: target.id,
		team: MAX_TEAMS,
	})

	setTeamAction({ playerId: target.id, team: 1.5 }, sender)
	assert.equal(target.team, MAX_TEAMS)
	assertSystemError(sender, /invalid team/i)

	lobby.lobbyType = 'ffa'
	setTeamAction({ team: 2 }, sender)
	assertSystemError(sender, /only available in teams/i)
})

test('setTeamLockAction allows only the host to lock other players before the match starts', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)
	clearSent(sender, target)

	setTeamLockAction({ playerId: outsider.id, locked: true }, target)
	assert.equal(outsider.isTeamLocked, false)
	assertSystemError(target, /only the host/i)

	setTeamLockAction({ playerId: sender.id, locked: true }, sender)
	assert.equal(sender.isTeamLocked, false)
	assertSystemError(sender, /cannot lock your own/i)

	setTeamLockAction({ playerId: target.id, locked: true }, sender)
	assert.equal(target.isTeamLocked, true)
	assertHasEnvelopeByAction(target, 'snapshot')

	lobby.isInGame = true
	setTeamLockAction({ playerId: target.id, locked: false }, sender)
	assert.equal(target.isTeamLocked, true)
	assertSystemError(sender, /unavailable once the match starts/i)
})

test('setLobbyTypeAction switches only valid group lobby types and resets group state', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)
	target.team = 2
	target.isReadyLobby = true
	target.isTeamLocked = true
	target.firstReady = true
	lobby.teamState.setLives(2, 4)
	clearSent(sender, target)

	setLobbyTypeAction({ lobbyType: 'ffa' }, target)
	assert.equal(lobby.lobbyType, 'teams')
	assertSystemError(target, /only the host/i)

	setLobbyTypeAction({ lobbyType: 'ffa' }, sender)
	assert.equal(lobby.lobbyType, 'ffa')
	assert.equal(lobby.teamState.getLives(2), 0)
	assert.deepEqual(
		getLobbyPlayers(lobby).map((player) => player.team),
		[null, null, null],
	)
	assert.equal(target.isReadyLobby, false)
	assert.equal(target.isTeamLocked, false)
	assert.equal(target.firstReady, false)
	assertHasEnvelopeByAction(outsider, 'snapshot')

	setLobbyTypeAction({ lobbyType: 'teams' }, sender)
	assert.equal(lobby.lobbyType, 'teams')
	assert.deepEqual(
		getLobbyPlayers(lobby).map((player) => player.team),
		[1, 1, 1],
	)
})

test('startGameAction enforces start rules and initializes active match state', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)
	lobby.options.starting_lives = 3
	lobby.teamState.ensureDeck(1).set('c_test', 'card')
	clearSent(sender, target, outsider)

	startGameAction(sender)

	assert.equal(lobby.isInGame, true)
	assert.equal(lobby.teamState.getDeck(1), undefined)
	for (const player of [sender, target, outsider]) {
		assert.equal(player.isInMatch, true)
		assert.equal(player.lives, 3)
		assert.equal(player.location, 'loc_selecting')
		assert.equal(player.furthestBlind, 0)
		assertEnvelopeCountByAction(player, 'startGame', 1)
		assertHasEnvelopeByAction(player, 'playerInfo')
	}
})

test('startGameAction reports concrete blocked reasons without starting invalid lobbies', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', false)
	target.team = 1
	outsider.team = 1

	startGameAction(target)
	assert.equal(lobby.isInGame, false)

	startGameAction(sender)
	assert.equal(lobby.isInGame, false)
	assertSystemError(sender, /assign players to at least two teams/i)

	lobby.lobbyType = '1v1'
	startGameAction(sender)
	assert.equal(lobby.isInGame, false)
	assertSystemError(sender, /not ready to start/i)
})
