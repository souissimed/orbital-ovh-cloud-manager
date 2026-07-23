import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { env } from '$env/dynamic/private';

function key() {
	const secret = env.CREDENTIAL_ENCRYPTION_KEY;
	if (!secret || secret.length < 24) {
		throw new Error('CREDENTIAL_ENCRYPTION_KEY must contain at least 24 characters');
	}
	return createHash('sha256').update(secret).digest();
}

export function encryptSecret(value: string) {
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', key(), iv);
	const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
	return [
		'v1',
		iv.toString('base64url'),
		cipher.getAuthTag().toString('base64url'),
		ciphertext.toString('base64url')
	].join('.');
}

export function decryptSecret(value: string) {
	const [version, iv, tag, ciphertext] = value.split('.');
	if (version !== 'v1' || !iv || !tag || !ciphertext) throw new Error('Invalid encrypted value');
	const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));
	decipher.setAuthTag(Buffer.from(tag, 'base64url'));
	return Buffer.concat([
		decipher.update(Buffer.from(ciphertext, 'base64url')),
		decipher.final()
	]).toString('utf8');
}

export function maskKey(value: string) {
	if (!value) return 'Not configured';
	if (value.length < 9) return '••••••••';
	return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}
