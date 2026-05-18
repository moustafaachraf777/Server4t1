import type Client from './Client.js'
import type {
	ActionHandlerArgs,
	ActionSendTeamMoney,
	ActionSyncMoney,
} from './actions.js'
import { getLobbyPlayer } from './lobbyRosterState.js'
import { sendSystemError, sendTeamServerAction } from './protocol/v2/index.js'
import { traceRuntimeEvent } from './runtimeTrace.js'

const normalizeMoney = (money: number) =>
	Number.isFinite(money) ? Math.floor(money) : 0

const isWholeDollarAmount = (money: number) =>
	Number.isFinite(money) && money >= 1 && Math.floor(money) === money

type TeamMoneyBlockedTraceFields = {
	lobbyCode?: string
	targetPlayerId?: string
	amount?: number
	reportedMoney?: number
}

const traceTeamMoneySendBlocked = (
	client: Client,
	reason: string,
	fields: TeamMoneyBlockedTraceFields,
) => {
	traceRuntimeEvent('team_money.send_blocked', {
		clientId: client.id,
		reason,
		...fields,
	})
}

const rejectTeamMoneySend = (
	client: Client,
	message: string,
	reason: string,
	fields: TeamMoneyBlockedTraceFields,
) => {
	traceTeamMoneySendBlocked(client, reason, fields)
	sendSystemError(client, message)
}

export const syncMoneyAction = (
	{ money }: ActionHandlerArgs<ActionSyncMoney>,
	client: Client,
) => {
	client.money = normalizeMoney(Number(money))
	traceRuntimeEvent('team_money.sync', {
		clientId: client.id,
		money: client.money,
	})
}

export const sendTeamMoneyAction = (
	{ targetPlayerId, amount, money }: ActionHandlerArgs<ActionSendTeamMoney>,
	client: Client,
) => {
	const lobby = client.lobby
	if (!lobby) {
		traceTeamMoneySendBlocked(client, 'no_lobby', { targetPlayerId, amount })
		return
	}

	const traceFields = { lobbyCode: lobby.code, targetPlayerId, amount }
	const rejectSend = (
		message: string,
		reason: string,
		fields: TeamMoneyBlockedTraceFields = traceFields,
	) => rejectTeamMoneySend(client, message, reason, fields)

	if (lobby.lobbyType !== 'teams') {
		return rejectSend(
			'Money sharing is only available in teams lobbies.',
			'not_teams',
		)
	}

	if (!lobby.isInGame) {
		return rejectSend(
			'Money sharing is only available during a run.',
			'not_in_game',
		)
	}

	if (!client.isInMatch) {
		return rejectSend('You are not in the current match.', 'sender_not_in_match')
	}

	const target = getLobbyPlayer(lobby, targetPlayerId)
	if (!target) {
		return rejectSend('Teammate not found.', 'target_not_found')
	}

	if (!target.isInMatch) {
		return rejectSend(
			'That teammate is not in the current match.',
			'target_not_in_match',
		)
	}

	if (target.id === client.id) {
		return rejectSend('You cannot send money to yourself.', 'self_target')
	}

	if ((client.team ?? 1) !== (target.team ?? 1)) {
		return rejectSend('You can only send money to teammates.', 'different_team')
	}

	// The client owns its current Balatro money total; the server only validates
	// lobby/team routing and the transfer shape. The reported balance still must
	// cover the transfer so negative/local-debt states cannot send money.
	client.money = normalizeMoney(Number(money))

	const transferAmount = Number(amount)
	if (!isWholeDollarAmount(transferAmount)) {
		return rejectSend(
			'Transfers must be whole-dollar amounts of at least $1.',
			'invalid_amount',
			{ ...traceFields, reportedMoney: client.money },
		)
	}

	if (client.money < transferAmount) {
		return rejectSend(
			'You do not have enough money to send.',
			'reported_money_below_amount',
			{
				...traceFields,
				amount: transferAmount,
				reportedMoney: client.money,
			},
		)
	}

	client.money -= transferAmount
	target.money += transferAmount
	traceRuntimeEvent('team_money.send_applied', {
		clientId: client.id,
		targetPlayerId: target.id,
		lobbyCode: lobby.code,
		amount: transferAmount,
		senderMoney: client.money,
		targetMoney: target.money,
	})

	sendTeamServerAction(client, {
		action: 'moneyUpdate',
		money: client.money,
		delta: -transferAmount,
		sourcePlayerId: target.id,
	})

	sendTeamServerAction(target, {
		action: 'moneyUpdate',
		money: target.money,
		delta: transferAmount,
		sourcePlayerId: client.id,
	})
}
