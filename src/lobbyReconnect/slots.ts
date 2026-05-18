import type { DisconnectedSlot, LobbyReconnectCarrier } from './shared.js'

export class LobbyReconnectStore {
	private slots: Map<string, DisconnectedSlot> = new Map()

	get = (playerId: string): DisconnectedSlot | undefined =>
		this.slots.get(playerId)

	set = (playerId: string, slot: DisconnectedSlot): DisconnectedSlot => {
		this.slots.set(playerId, slot)
		return slot
	}

	delete = (playerId: string): boolean => this.slots.delete(playerId)

	find = (
		predicate: (slot: DisconnectedSlot) => boolean,
	): DisconnectedSlot | undefined => {
		for (const slot of this.slots.values()) {
			if (predicate(slot)) {
				return slot
			}
		}
		return undefined
	}

	getAll = (): DisconnectedSlot[] => Array.from(this.slots.values())
}

export const getLobbyDisconnectedSlot = (
	lobby: unknown,
	playerId: string,
): DisconnectedSlot | undefined => {
	const carrier = lobby as LobbyReconnectCarrier
	return (
		carrier.getDisconnectedSlot?.(playerId) ??
		carrier.disconnectedSlots?.get(playerId)
	)
}

export const setLobbyDisconnectedSlot = (
	lobby: unknown,
	playerId: string,
	slot: DisconnectedSlot,
): DisconnectedSlot | undefined => {
	const carrier = lobby as LobbyReconnectCarrier
	return (
		carrier.setDisconnectedSlot?.(playerId, slot) ??
		carrier.disconnectedSlots?.set(playerId, slot)
	)
}

export const deleteLobbyDisconnectedSlot = (
	lobby: unknown,
	playerId: string,
): boolean => {
	const carrier = lobby as LobbyReconnectCarrier
	return (
		carrier.deleteDisconnectedSlot?.(playerId) ??
		!!carrier.disconnectedSlots?.delete(playerId)
	)
}

export const findLobbyDisconnectedSlot = (
	lobby: unknown,
	predicate: (slot: DisconnectedSlot) => boolean,
): DisconnectedSlot | undefined => {
	const carrier = lobby as LobbyReconnectCarrier
	return (
		carrier.findDisconnectedSlot?.(predicate) ??
		carrier.disconnectedSlots?.find(predicate)
	)
}

export const getLobbyDisconnectedSlots = (
	lobby: unknown,
): DisconnectedSlot[] => {
	const carrier = lobby as LobbyReconnectCarrier
	return (
		carrier.getDisconnectedSlots?.() ??
		carrier.disconnectedSlots?.getAll() ??
		[]
	)
}
