export type ActionGetEndGameJokersResponse = {
	action: 'getEndGameJokers'
	targetPlayerId?: string
}
export type ActionReceiveEndGameJokersResponse = {
	action: 'receiveEndGameJokers'
	keys: string
	sourcePlayerId?: string
	requesterPlayerId?: string
}
export type ActionGetNemesisDeckResponse = {
	action: 'getNemesisDeck'
	targetPlayerId?: string
}
export type ActionReceiveNemesisDeckResponse = {
	action: 'receiveNemesisDeck'
	cards: string
	sourcePlayerId?: string
	requesterPlayerId?: string
}
export type ActionGetNemesisStatsResponse = {
	action: 'endGameStatsRequested'
	targetPlayerId?: string
}
export type ActionReceiveNemesisStatsResponse = {
	action: 'nemesisEndGameStats'
	reroll_count: string
	reroll_cost_total: string
	vouchers: string
}

export type ActionClientFeatureEndGame =
	| ActionGetEndGameJokersResponse
	| ActionReceiveEndGameJokersResponse
	| ActionGetNemesisDeckResponse
	| ActionReceiveNemesisDeckResponse
	| ActionGetNemesisStatsResponse
	| ActionReceiveNemesisStatsResponse
