import assert from 'node:assert/strict'
import test from 'node:test'
import { InsaneInt, parseFiniteInsaneInt } from '../src/InsaneInt.js'

const score = (value: string) => InsaneInt.fromString(value)

test('InsaneInt parses and serializes supported score notations', () => {
	for (const value of ['0', '5', '1e6', '3e20', 'e1e20', 'ee1e20']) {
		assert.equal(score(value).toString(), value)
	}
})

test('InsaneInt normalizes hash-expanded notation to leading-e notation', () => {
	assert.equal(score('1e20#2').toString(), 'ee1e20')
})

test('InsaneInt compares normal, scientific, and leading-e scores by scale', () => {
	assert.equal(score('2').greaterThan(score('1')), true)
	assert.equal(score('1e6').greaterThan(score('9e5')), true)
	assert.equal(score('e1e20').greaterThan(score('9e999999')), true)
	assert.equal(score('1e20').lessThan(score('e1e20')), true)
	assert.equal(score('3e20').equalTo(score('3e20')), true)
})

test('InsaneInt addition preserves score scale for modded values', () => {
	assert.equal(score('1e20').add(score('2e20')).toString(), '3e20')
	assert.equal(score('9e5').add(score('1e5')).toString(), '1e6')
	assert.equal(score('e1e20').add(score('1')).toString(), 'e1e20')
})

test('InsaneInt division preserves score scale and handles zero divisors', () => {
	assert.equal(score('6e10').div(score('3')).toString(), '2e10')
	assert.equal(score('5').div(score('0')).toString(), '0')
})

test('InsaneInt clones existing values without aliasing the original object', () => {
	const original = score('e1e20')
	const clone = InsaneInt.fromString(original)

	assert.notEqual(clone, original)
	assert.equal(clone.toString(), original.toString())
})

test('parseFiniteInsaneInt rejects blank and non-finite score strings', () => {
	assert.equal(parseFiniteInsaneInt(''), null)
	assert.equal(parseFiniteInsaneInt('   '), null)
	assert.equal(parseFiniteInsaneInt('NaN'), null)
	assert.equal(parseFiniteInsaneInt('Infinity'), null)
	assert.equal(parseFiniteInsaneInt('not-a-score'), null)
	assert.equal(parseFiniteInsaneInt(' e1e20 ')?.toString(), 'e1e20')
})
