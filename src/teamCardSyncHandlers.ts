import type Client from './Client.js'
import type {
	ActionHandlerArgs,
	ActionTeamCardSync,
	ActionTeamCardSyncRequest,
	ActionTeamHandLevelSync,
	ActionTeamHandLevelSyncRequest,
} from './actions.js'
import { getLobbyActiveTeamPlayers } from './lobbyPlayerState/queries.js'
import { sendSyncServerAction } from './protocol/v2/index.js'

const getTeamReplayContext = (client: Client) => {
	const lobby = client.lobby
	if (!lobby || lobby.lobbyType !== 'teams') {
		return null
	}

	if (lobby.isInGame && !client.isInMatch) {
		return null
	}

	return {
		lobby,
		teamId: client.team ?? 1,
	}
}

const getActiveTeamSyncContext = (client: Client) => {
	const context = getTeamReplayContext(client)
	if (!context || !context.lobby.isInGame || !client.isInMatch) {
		return null
	}

	return {
		...context,
		teammates: getLobbyActiveTeamPlayers(context.lobby, context.teamId).filter(
			(player) => player.id !== client.id,
		),
	}
}

const sendTeamSyncToTeammates = (
	teammates: Parameters<typeof sendSyncServerAction>[0][],
	action: Parameters<typeof sendSyncServerAction>[1],
) => teammates.forEach((teammate) => sendSyncServerAction(teammate, action))

const normalizeReportedHandLevel = (level: unknown) => {
	const numericLevel = Number(level)
	if (!Number.isFinite(numericLevel)) {
		return null
	}

	return Math.trunc(numericLevel)
}

export const syncTeamDeckForClient = (client: Client) => {
	const context = getTeamReplayContext(client)
	if (!context) return

	const { lobby, teamId } = context
	const teamDeck = lobby.teamState.getDeck(teamId)

	if (!teamDeck || teamDeck.size === 0) return

	for (const [cardKey, cardData] of teamDeck.entries()) {
		sendSyncServerAction(client, {
			action: 'teamCardSync',
			playerId: 'SERVER',
			username: 'SERVER',
			cardKey,
			actionType: cardData ? 'sync' : 'removed',
			cardData: cardData ?? undefined,
		} as ActionTeamCardSync)
	}
}

export const syncTeamHandLevelsForClient = (client: Client) => {
	const context = getTeamReplayContext(client)
	if (!context) return

	const { lobby, teamId } = context
	const teamHandLevels = lobby.teamState.getHandLevels(teamId)

	if (!teamHandLevels || teamHandLevels.size === 0) return

	for (const [hand, level] of teamHandLevels.entries()) {
		sendSyncServerAction(client, {
			action: 'teamHandLevelSync',
			playerId: 'SERVER',
			username: 'SERVER',
			hand,
			level,
		} as ActionTeamHandLevelSync)
	}
}

export const teamCardSyncAction = (
	args: ActionHandlerArgs<ActionTeamCardSyncRequest>,
	client: Client,
) => {
	const context = getActiveTeamSyncContext(client)
	if (!context) return

	const { lobby, teamId: senderTeam, teammates } = context
	const teamDeck = lobby.teamState.ensureDeck(senderTeam)

	if (args.actionType === 'removed') {
		teamDeck.set(args.cardKey, null)
	} else if (args.cardData) {
		teamDeck.set(args.cardKey, args.cardData)
	} else {
		return
	}

	sendTeamSyncToTeammates(teammates, {
		action: 'teamCardSync',
		playerId: client.id,
		username: client.username,
		cardKey: args.cardKey,
		actionType: args.actionType,
		cardData: args.cardData,
	})
}

export const teamHandLevelSyncAction = (
	args: ActionHandlerArgs<ActionTeamHandLevelSyncRequest>,
	client: Client,
) => {
	const context = getActiveTeamSyncContext(client)
	if (!context) return

	const hand = typeof args.hand === 'string' ? args.hand : ''
	const level = normalizeReportedHandLevel(args.level)
	if (!hand || level === null) {
		return
	}

	const { lobby, teamId: senderTeam, teammates } = context
	const teamHandLevels = lobby.teamState.ensureHandLevels(senderTeam)

	const previousLevel = teamHandLevels.get(hand)
	if (previousLevel === level) {
		return
	}

	teamHandLevels.set(hand, level)

	sendTeamSyncToTeammates(teammates, {
		action: 'teamHandLevelSync',
		playerId: client.id,
		username: client.username,
		hand,
		level,
	})
}
