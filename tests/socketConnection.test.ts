import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import type { AddressInfo, Socket } from 'node:net'
import test from 'node:test'
import { createSocketConnectionHandler } from '../src/socket/socketConnection.js'

const INPUT_LIMIT_BYTES = 1024 * 1024

class FakeSocket extends EventEmitter {
	allowHalfOpen = true
	destroyed = false
	ended = false
	readonly writes: string[] = []

	setNoDelay() {
		return this
	}

	setKeepAlive() {
		return this
	}

	address(): AddressInfo {
		return {
			address: '127.0.0.1',
			family: 'IPv4',
			port: 12345,
		}
	}

	write(data: string) {
		this.writes.push(data)
		return true
	}

	end() {
		this.ended = true
		this.destroyed = true
		return this
	}

	emitData(data: string) {
		this.emit('data', Buffer.from(data))
	}

	emitEnd() {
		this.emit('end')
	}

	emitError(error: Error & { code?: string }) {
		this.emit('error', error)
	}
}

const connectFakeSocket = () => {
	const socket = new FakeSocket()
	const messages: string[] = []
	const disconnects: Array<{ reason: string; message?: string }> = []

	createSocketConnectionHandler({
		onMessage: (message) => messages.push(message),
		onDisconnected: (_client, context) =>
			disconnects.push({
				reason: context.reason,
				message: context.error?.message,
			}),
	})(socket as unknown as Socket)

	return { socket, messages, disconnects }
}

const withMutedConsoleWarn = (action: () => void) => {
	const originalConsoleWarn = console.warn
	console.warn = () => undefined
	try {
		action()
	} finally {
		console.warn = originalConsoleWarn
	}
}

const withMutedConsoleLog = (action: () => void) => {
	const originalConsoleLog = console.log
	console.log = () => undefined
	try {
		action()
	} finally {
		console.log = originalConsoleLog
	}
}

test('socket connection buffers split newline-delimited messages', () => {
	const { socket, messages, disconnects } = connectFakeSocket()

	socket.emitData('{"a":1')
	assert.deepEqual(messages, [])

	socket.emitData('}\n{"b":2}\n')

	assert.deepEqual(messages, ['{"a":1}', '{"b":2}'])

	withMutedConsoleLog(() => {
		socket.emitEnd()
	})
	assert.equal(disconnects.length, 1)
	assert.equal(disconnects[0].reason, 'end')
})

test('socket connection closes incomplete messages that exceed the input limit', () => {
	const { socket, messages, disconnects } = connectFakeSocket()

	withMutedConsoleWarn(() => {
		socket.emitData('x'.repeat(INPUT_LIMIT_BYTES + 1))
	})

	assert.equal(socket.ended, true)
	assert.deepEqual(messages, [])
	assert.equal(disconnects.length, 1)
	assert.equal(disconnects[0].reason, 'input_limit')
	assert.match(disconnects[0].message ?? '', /incomplete socket message exceeded/)
})

test('socket connection closes complete messages that exceed the input limit', () => {
	const { socket, messages, disconnects } = connectFakeSocket()

	withMutedConsoleWarn(() => {
		socket.emitData(`${'x'.repeat(INPUT_LIMIT_BYTES + 1)}\n`)
	})

	assert.equal(socket.ended, true)
	assert.deepEqual(messages, [])
	assert.equal(disconnects.length, 1)
	assert.equal(disconnects[0].reason, 'input_limit')
	assert.match(disconnects[0].message ?? '', /socket message exceeded/)
})

test('socket connection reports expected socket errors only once', () => {
	const { socket, messages, disconnects } = connectFakeSocket()
	const resetError = Object.assign(new Error('connection reset'), {
		code: 'ECONNRESET',
	})

	withMutedConsoleWarn(() => {
		socket.emitError(resetError)
		socket.emitEnd()
		socket.emitData('{"late":true}\n')
	})

	assert.deepEqual(messages, [])
	assert.equal(disconnects.length, 1)
	assert.equal(disconnects[0].reason, 'error')
	assert.match(disconnects[0].message ?? '', /connection reset/)
})

test('socket connection input-limit close ignores later socket events', () => {
	const { socket, messages, disconnects } = connectFakeSocket()
	const lateError = Object.assign(new Error('late reset'), {
		code: 'ECONNRESET',
	})

	withMutedConsoleWarn(() => {
		socket.emitData('x'.repeat(INPUT_LIMIT_BYTES + 1))
		socket.emitEnd()
		socket.emitError(lateError)
		socket.emitData('{"late":true}\n')
	})

	assert.equal(socket.ended, true)
	assert.deepEqual(messages, [])
	assert.equal(disconnects.length, 1)
	assert.equal(disconnects[0].reason, 'input_limit')
	assert.match(disconnects[0].message ?? '', /incomplete socket message exceeded/)
})
