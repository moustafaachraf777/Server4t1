export function generateSeed(length = 8) {
	let result = ''
	const characters = 'ABCDEFGHIJKLMNPQRSTUVWXYZ123456789'
	for (let counter = 0; counter < length; counter++) {
		result += characters.charAt(Math.floor(Math.random() * characters.length))
	}
	return result
}
