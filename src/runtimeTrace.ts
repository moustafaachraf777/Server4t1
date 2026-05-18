const isRuntimeTraceEnabled = () => process.env.MP_RUNTIME_TRACE === '1'

const formatRuntimeTraceValue = (value: unknown): string => {
	if (
		typeof value === 'string' ||
		typeof value === 'number' ||
		typeof value === 'boolean'
	) {
		return String(value)
	}
	if (value === null) return 'null'
	if (value === undefined) return 'undefined'
	return `<${typeof value}>`
}

export const traceRuntimeEvent = (
	event: string,
	fields: Record<string, unknown> = {},
) => {
	if (!isRuntimeTraceEnabled()) return

	const details = Object.keys(fields)
		.sort()
		.map((key) => `${key}=${formatRuntimeTraceValue(fields[key])}`)
		.join(' ')
	const suffix = details ? ` ${details}` : ''
	console.log(`${new Date().toISOString()}: [runtime] ${event}${suffix}`)
}
