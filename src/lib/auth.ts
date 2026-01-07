// https://accounts.zoho.com/oauth/v2/auth?{client_id}&response_type==code&redirect_uri={redirect_uri}&scope={scope}&access_type={offline or online}
import type { Bindings } from '../index';

export function buildOauthUrl(env: Bindings) {
	const { ZOHO_CLIENT_ID } = env;
	const oauthUrl = new URL('https://accounts.zoho.com/oauth/v2/auth');
	const redirectUri = `CLOUDFLARED_URL/oauth/callback`;

	const params: Record<string, string> = {
		response_type: 'code',
		access_type: 'offline',
		client_id: ZOHO_CLIENT_ID,
		redirect_uri: redirectUri,
		scope: 'ZohoMail.messages.READ',
	};

	Object.keys(params).map((key) => {
		oauthUrl.searchParams.set(key, params[key]);
	});

	return oauthUrl;
}

export function buildTokenUrl(env: Bindings, code: string) {
	const tokenUrl = new URL('https://accounts.zoho.com/oauth/v2/token');
	const { ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET } = env;

	const params: Record<string, string> = {
		code: code,
		grant_type: 'authorization_code',
		client_id: ZOHO_CLIENT_ID,
		client_secret: ZOHO_CLIENT_SECRET,
		redirect_uri: 'CLOUDFLARED_URL/oauth/callback',
		scope: 'ZohoMail.messages.READ',
	};

	Object.keys(params).map((key) => {
		tokenUrl.searchParams.set(key, params[key]);
	});

	return tokenUrl;
}

export async function getToken(env: Bindings, code: string) {
	const tokenUrl = buildTokenUrl(env, code);

	try {
		const response = await fetch(tokenUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
		});

		return response;
	} catch (err) {
		throw err;
	}
}
