function base64UrlEncode(bytes: Uint8Array): string {
	let binary = '';
	for (let i = 0; i < bytes.length; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateRandomString(byteLength = 32): string {
	const bytes = new Uint8Array(byteLength);
	crypto.getRandomValues(bytes);
	return base64UrlEncode(bytes);
}

export async function generatePkcePair(): Promise<{
	codeVerifier: string;
	codeChallenge: string;
	state: string;
}> {
	const codeVerifier = generateRandomString(48);
	const state = generateRandomString(24);
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
	const codeChallenge = base64UrlEncode(new Uint8Array(digest));
	return { codeVerifier, codeChallenge, state };
}
