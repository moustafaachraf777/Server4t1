import assert from 'node:assert/strict'
import test from 'node:test'
import { refreshLobbyNemesisAssignments } from '../src/lobbyNemesis.js'
import { getLobbyPlayerMap } from '../src/lobbyRosterState.js'
import { createLobbyMatch } from './helpers.js'

test('refreshLobbyNemesisAssignments never assigns same-team nemeses in teams lobbies', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	sender.team = 1
	target.team = 1
	outsider.team = 2
	sender.nemesisPlayerId = target.id
	target.nemesisPlayerId = outsider.id
	outsider.nemesisPlayerId = sender.id

	refreshLobbyNemesisAssignments(
		lobby.code,
		lobby.lobbyType,
		getLobbyPlayerMap(lobby),
		true,
	)

	assert.equal(sender.nemesisPlayerId, outsider.id)
	assert.equal(target.nemesisPlayerId, outsider.id)
	assert.ok([sender.id, target.id].includes(outsider.nemesisPlayerId ?? ''))
	for (const player of [sender, target, outsider]) {
		assert.notEqual(player.nemesisPlayerId, player.id)
	}
})

test('refreshLobbyNemesisAssignments preserves inactive candidates only outside active-match filtering', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('ffa', true)
	outsider.isInMatch = false
	sender.nemesisPlayerId = outsider.id

	refreshLobbyNemesisAssignments(
		lobby.code,
		lobby.lobbyType,
		getLobbyPlayerMap(lobby),
		false,
	)

	assert.equal(sender.nemesisPlayerId, outsider.id)

	refreshLobbyNemesisAssignments(
		lobby.code,
		lobby.lobbyType,
		getLobbyPlayerMap(lobby),
		true,
	)

	assert.equal(sender.nemesisPlayerId, target.id)
	assert.notEqual(sender.nemesisPlayerId, outsider.id)
})

test('refreshLobbyNemesisAssignments clears nemesis ids when no valid candidate exists', () => {
	const { lobby, sender, target, outsider } = createLobbyMatch('teams', true)
	sender.team = 1
	target.team = 1
	outsider.team = 1
	sender.nemesisPlayerId = target.id
	target.nemesisPlayerId = outsider.id
	outsider.nemesisPlayerId = sender.id

	refreshLobbyNemesisAssignments(
		lobby.code,
		lobby.lobbyType,
		getLobbyPlayerMap(lobby),
		true,
	)

	assert.equal(sender.nemesisPlayerId, null)
	assert.equal(target.nemesisPlayerId, null)
	assert.equal(outsider.nemesisPlayerId, null)
})
