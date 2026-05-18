export class LobbySessionState {
	ownerId: string
	firstReadyAt: number | null = null
	handyAllowMPExtension = new Map<string, boolean>()

	constructor(ownerId: string) {
		this.ownerId = ownerId
	}

	setOwnerId = (ownerId: string) => {
		this.ownerId = ownerId
	}

	getFirstReadyAt = () => this.firstReadyAt

	setFirstReadyAt = (firstReadyAt: number | null) => {
		this.firstReadyAt = firstReadyAt
	}

	clearFirstReadyAt = () => {
		this.firstReadyAt = null
	}

	setHandyExtensionAllowed = (playerId: string, enabled: boolean) => {
		this.handyAllowMPExtension.set(playerId, enabled)
	}

	deleteHandyExtensionAllowed = (playerId: string) => {
		this.handyAllowMPExtension.delete(playerId)
	}

	areAllHandyExtensionsEnabled = () =>
		Array.from(this.handyAllowMPExtension.values()).every(Boolean)
}
