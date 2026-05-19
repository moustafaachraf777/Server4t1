import type Client from './Client.js'
import { parseFiniteInsaneInt } from './InsaneInt.js'
import type { ActionHandlerArgs, ActionPlayHand, BlindKind } from './actions.js'
import { sumScores } from './blindScoring.js'
import {
	loseLobbyTeamLife,
	resetLobbyTeamLifeBlocker,
} from './lobbyPlayerState/lives.js'
import { broadcastLobbyMatchPlayerStates } from './lobbyPlayerState/broadcasts.js'
import { getLobbyActiveTeamPlayers } from './lobbyPlayerState/queries.js'
import { resolveTeamsGameOver } from './matchGameOver.js'
import { preparePlayerForStartedBlind } from './playerState.js'
import { sendMatchServerAction } from './protocol/v2/index.js'

const endTeamCoopBlind = (teammates: ReturnType<typeof getLobbyActiveTeamPlayers>, lost: boolean) =>
	teammates.forEach((teammate) => {
		teammate.firstReady = false
		teammate.coopBlindActive = false
		teammate.activeBlindStarted = false
		sendMatchServerAction(teammate, { action: 'endPvP', lost })
	})

const parseReportedBlindTarget = (
	blindTarget: ActionHandlerArgs<ActionPlayHand>['blindTarget'],
) => {
	if (typeof blindTarget !== 'string' || blindTarget.length === 0) {
		return null
	}

	return parseFiniteInsaneInt(blindTarget)
}

export const startTeamCoopBlindIfReady = (
	client: Client,
	blindKind: BlindKind,
) => {
	const lobby = client.lobby
	if (!lobby || lobby.lobbyType !== 'teams' || blindKind === 'pvp') {
		return false
	}

	const teamId = client.team ?? 1
	const teammates = getLobbyActiveTeamPlayers(lobby, teamId)
	lobby.teamState.deleteBlindTarget(teamId)
	resetLobbyTeamLifeBlocker(lobby, teamId)
	lobby.teamState.deleteResolvedCoopTeam(teamId)

	for (const teammate of teammates) {
		preparePlayerForStartedBlind(teammate, true)
	}

	for (const teammate of teammates) {
		sendMatchServerAction(teammate, { action: 'startBlind' })
	}
	broadcastLobbyMatchPlayerStates(lobby, teammates)

	return true
}

export const handleTeamCoopBlindPlayHand = (
	blindTarget: ActionHandlerArgs<ActionPlayHand>['blindTarget'],
	client: Client,
) => {
	const lobby = client.lobby
	if (!lobby || lobby.lobbyType !== 'teams' || !client.coopBlindActive) {
		return false
	}

	const teamId = client.team ?? 1
	const parsedBlindTarget = parseReportedBlindTarget(blindTarget)
	if (parsedBlindTarget) {
		lobby.teamState.setBlindTarget(teamId, parsedBlindTarget)
	}

	if (lobby.teamState.hasResolvedCoopTeam(teamId)) {
		return true
	}

	const teammates = getLobbyActiveTeamPlayers(lobby, teamId)
	const teamScore = sumScores(teammates)
	const teamBlindTarget =
		lobby.teamState.getBlindTarget(teamId) ?? parsedBlindTarget
	if (!teamBlindTarget) {
		return true
	}

	const beatBlind = !teamScore.lessThan(teamBlindTarget)

	if (beatBlind) {
		lobby.teamState.addResolvedCoopTeam(teamId)
		lobby.teamState.deleteBlindTarget(teamId)
		endTeamCoopBlind(teammates, false)
		return true
	}

	const allTeammatesFinished = teammates.every(
		(player) => player.handsLeft === 0,
	)
	if (!allTeammatesFinished) {
		return true
	}

	lobby.teamState.addResolvedCoopTeam(teamId)
	const remainingLives = loseLobbyTeamLife(
		lobby,
		teamId,
		'team_coop_blind_failed',
	)
	if (remainingLives <= 0) {
		lobby.teamState.deleteBlindTarget(teamId)
		for (const teammate of teammates) {
			teammate.coopBlindActive = false
			teammate.activeBlindStarted = false
		}
		resolveTeamsGameOver(lobby, teamId)
		return true
	}

	lobby.teamState.deleteBlindTarget(teamId)
	endTeamCoopBlind(teammates, true)

	return true
}
