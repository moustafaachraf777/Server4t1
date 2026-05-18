import type Lobby from '../Lobby.js'

export type EndGameSnapshot = {
	jokers?: string
	deck?: string
}

export class LobbyEndGameSnapshotStore {
	private snapshots: Map<string, EndGameSnapshot> = new Map()

	clear = () => {
		this.snapshots.clear()
	}

	get = (playerId: string): EndGameSnapshot | undefined =>
		this.snapshots.get(playerId)

	store = (playerId: string, snapshot: EndGameSnapshot): EndGameSnapshot => {
		const existing = this.snapshots.get(playerId) ?? {}
		const nextSnapshot = { ...existing, ...snapshot }
		this.snapshots.set(playerId, nextSnapshot)
		return nextSnapshot
	}
}

type LobbyEndGameSnapshotCarrier = {
	clearEndGameSnapshots?: () => void
	getEndGameSnapshot?: (playerId: string) => EndGameSnapshot | undefined
	storeEndGameSnapshot?: (
		playerId: string,
		snapshot: EndGameSnapshot,
	) => EndGameSnapshot | undefined
	endGameSnapshots?: LobbyEndGameSnapshotStore
}

export const clearLobbyEndGameSnapshots = (
	lobby: Lobby | LobbyEndGameSnapshotCarrier,
) => {
	const carrier = lobby as LobbyEndGameSnapshotCarrier
	if (carrier.clearEndGameSnapshots) {
		carrier.clearEndGameSnapshots()
		return
	}

	carrier.endGameSnapshots?.clear()
}

export const getLobbyEndGameSnapshot = (
	lobby: Lobby | LobbyEndGameSnapshotCarrier,
	playerId: string,
) => {
	const carrier = lobby as LobbyEndGameSnapshotCarrier
	return (
		carrier.getEndGameSnapshot?.(playerId) ??
		carrier.endGameSnapshots?.get(playerId)
	)
}

export const storeLobbyEndGameSnapshot = (
	lobby: Lobby | LobbyEndGameSnapshotCarrier,
	playerId: string,
	snapshot: EndGameSnapshot,
) => {
	const carrier = lobby as LobbyEndGameSnapshotCarrier
	return (
		carrier.storeEndGameSnapshot?.(playerId, snapshot) ??
		carrier.endGameSnapshots?.store(playerId, snapshot)
	)
}

export const getLobbyEndGameJokersSnapshot = (
	lobby: Lobby | LobbyEndGameSnapshotCarrier,
	playerId: string,
) => getLobbyEndGameSnapshot(lobby, playerId)?.jokers

export const storeLobbyEndGameJokersSnapshot = (
	lobby: Lobby | LobbyEndGameSnapshotCarrier,
	playerId: string,
	jokers: string,
) => storeLobbyEndGameSnapshot(lobby, playerId, { jokers })

export const getLobbyEndGameDeckSnapshot = (
	lobby: Lobby | LobbyEndGameSnapshotCarrier,
	playerId: string,
) => getLobbyEndGameSnapshot(lobby, playerId)?.deck

export const storeLobbyEndGameDeckSnapshot = (
	lobby: Lobby | LobbyEndGameSnapshotCarrier,
	playerId: string,
	deck: string,
) => storeLobbyEndGameSnapshot(lobby, playerId, { deck })
