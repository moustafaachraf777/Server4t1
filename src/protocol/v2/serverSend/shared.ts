import type { ActionServerToClient } from '../../../actions.js'
import { PROTOCOL_V2_ACTION_ROUTE_ENTRIES } from '../routeDescriptors.js'
import { sendProtocolV2EnvelopeOrUtilityAction } from '../serverEnvelope.js'

type ProtocolV2CapableClient = Parameters<
	typeof sendProtocolV2EnvelopeOrUtilityAction
>[0]

type ProtocolServerActionName = Exclude<
	ActionServerToClient['action'],
	'keepAlive' | 'keepAliveAck'
>

type ProtocolServerActionOwnershipEntry = {
	actionName: ProtocolServerActionName
	family: 'system' | 'lobby' | 'match' | 'team' | 'sync' | 'endgame' | 'feature'
}

export type {
	ProtocolServerActionName,
	ProtocolServerActionOwnershipEntry,
	ProtocolV2CapableClient,
}

const protocolServerActionOwnership = (
	actionName: ProtocolServerActionOwnershipEntry['actionName'],
	family: ProtocolServerActionOwnershipEntry['family'],
): ProtocolServerActionOwnershipEntry => ({
	actionName,
	family,
})

export const protocolServerFamilyOwnership = (
	family: ProtocolServerActionOwnershipEntry['family'],
	actionNames: readonly ProtocolServerActionOwnershipEntry['actionName'][],
): readonly ProtocolServerActionOwnershipEntry[] =>
	actionNames.map((actionName) =>
		protocolServerActionOwnership(actionName, family),
	)

export const sendProtocolServerAction = (
	client: ProtocolV2CapableClient,
	action: ActionServerToClient,
) => {
	sendProtocolV2EnvelopeOrUtilityAction(client, action)
}

export const assertProtocolServerActionCoverage = <
	TEntry extends ProtocolServerActionOwnershipEntry,
>(
	entries: readonly TEntry[],
) => {
	const expectedFamiliesByAction = new Map(
		PROTOCOL_V2_ACTION_ROUTE_ENTRIES.filter(
			(entry) => entry.protocol.direction === 'server_to_client',
		).map((entry) => [entry.actionName, entry.protocol.family] as const),
	)
	const seenFamiliesByAction = new Map<string, string>()

	for (const entry of entries) {
		const existingOwner = seenFamiliesByAction.get(entry.actionName)
		if (existingOwner) {
			throw new Error(
				`Duplicate outbound protocol action ownership for ${entry.actionName}: ${existingOwner} and ${entry.family}`,
			)
		}

		const expectedFamily = expectedFamiliesByAction.get(entry.actionName)
		if (!expectedFamily) {
			throw new Error(
				`Outbound protocol action owner has no descriptor for ${entry.actionName}`,
			)
		}

		if (expectedFamily !== entry.family) {
			throw new Error(
				`Outbound protocol action ${entry.actionName} is owned by ${entry.family} but descriptor family is ${expectedFamily}`,
			)
		}

		seenFamiliesByAction.set(entry.actionName, entry.family)
	}

	for (const [actionName] of expectedFamiliesByAction) {
		if (!seenFamiliesByAction.has(actionName)) {
			throw new Error(
				`Missing outbound protocol action owner for ${actionName}`,
			)
		}
	}

	return entries
}

export const buildProtocolServerActionFamilyLookup = (
	entries: readonly ProtocolServerActionOwnershipEntry[],
) =>
	Object.freeze(
		entries.reduce<
			Partial<
				Record<
					ProtocolServerActionOwnershipEntry['actionName'],
					ProtocolServerActionOwnershipEntry['family']
				>
			>
		>((acc, entry) => {
			acc[entry.actionName] = entry.family
			return acc
		}, {}),
	)
