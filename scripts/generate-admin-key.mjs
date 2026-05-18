import { generateKeyPairSync } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const publicKeyPath = resolve(projectRoot, 'admin_public.pem')
const privateKeyPath = resolve(projectRoot, 'admin_private.pem')

const publicExists = existsSync(publicKeyPath)
const privateExists = existsSync(privateKeyPath)

if (publicExists && privateExists) {
	console.log(`Admin keypair already exists at ${publicKeyPath} and ${privateKeyPath}`)
	process.exit(0)
}

if (publicExists || privateExists) {
	console.error(
		'Admin keypair is incomplete. Delete the existing admin_public.pem/admin_private.pem files and rerun this script.',
	)
	process.exit(1)
}

const { publicKey, privateKey } = generateKeyPairSync('ed25519')

writeFileSync(
	publicKeyPath,
	publicKey.export({
		type: 'spki',
		format: 'pem',
	}),
)

writeFileSync(
	privateKeyPath,
	privateKey.export({
		type: 'pkcs8',
		format: 'pem',
	}),
)

console.log(`Generated admin public key: ${publicKeyPath}`)
console.log(`Generated admin private key: ${privateKeyPath}`)
