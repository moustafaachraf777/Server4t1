import assert from 'node:assert/strict'
import test from 'node:test'
import { traceRuntimeEvent } from '../src/runtimeTrace.js'

const withRuntimeTraceEnv = (value: string | undefined, action: () => void) => {
	const previousValue = process.env.MP_RUNTIME_TRACE
	if (value === undefined) {
		delete process.env.MP_RUNTIME_TRACE
	} else {
		process.env.MP_RUNTIME_TRACE = value
	}

	try {
		action()
	} finally {
		if (previousValue === undefined) {
			delete process.env.MP_RUNTIME_TRACE
		} else {
			process.env.MP_RUNTIME_TRACE = previousValue
		}
	}
}

const captureConsoleLog = (action: () => void) => {
	const originalConsoleLog = console.log
	const logs: string[] = []
	console.log = (message?: unknown, ...extra: unknown[]) => {
		logs.push([message, ...extra].map(String).join(' '))
	}

	try {
		action()
	} finally {
		console.log = originalConsoleLog
	}

	return logs
}

test('traceRuntimeEvent is quiet unless runtime tracing is explicitly enabled', () => {
	for (const value of [undefined, '0', 'true']) {
		const logs = captureConsoleLog(() => {
			withRuntimeTraceEnv(value, () => {
				traceRuntimeEvent('team_money.sync', { playerId: 'p1' })
			})
		})

		assert.deepEqual(logs, [])
	}
})

test('traceRuntimeEvent writes stable sorted field output when enabled', () => {
	const logs = captureConsoleLog(() => {
		withRuntimeTraceEnv('1', () => {
			traceRuntimeEvent('team_money.send_applied', {
				playerId: 'p1',
				amount: 3,
				ok: true,
			})
		})
	})

	assert.equal(logs.length, 1)
	assert.match(
		logs[0],
		/^\d{4}-\d{2}-\d{2}T.*: \[runtime\] team_money\.send_applied amount=3 ok=true playerId=p1$/,
	)
})

test('traceRuntimeEvent formats non-primitive values without dumping payloads', () => {
	const logs = captureConsoleLog(() => {
		withRuntimeTraceEnv('1', () => {
			traceRuntimeEvent('end_game.response_received', {
				nullValue: null,
				objectValue: { nested: true },
				undefinedValue: undefined,
			})
		})
	})

	assert.equal(logs.length, 1)
	assert.match(
		logs[0],
		/ end_game\.response_received nullValue=null objectValue=<object> undefinedValue=undefined$/,
	)
})
