import { z } from 'zod';
import Client from './client';
import type { Bindings } from '../index';

const TokenParamsSchema = z.object({
	response_type: z.string(),
	access_type: z.string(),
	client_id: z.string(),
	redirect_uri: z.string().optional(),
	scope: z.string(),
});

const AuthParamsSchema = z.object({
	code: z.string(),
	grant_type: z.string().optional(),
	client_id: z.string().optional(),
	client_secret: z.string().optional(),
	redirect_uri: z.string(),
	scope: z.string(),
});

const RefreshParamsSchema = z.object({
	grant_type: z.string().optional(),
	client_id: z.string().optional(),
	client_secret: z.string().optional(),
	refresh_token: z.string().optional(),
});

type TokenParams = z.infer<typeof TokenParamsSchema>;
type AuthParams = z.infer<typeof AuthParamsSchema>;
type RefreshParams = z.infer<typeof RefreshParamsSchema>;

export class OauthClient extends Client {
	tokenUrl: string;
	authUrl: string;
	redirectUrl: string;

	constructor(baseUrl: string, env: Bindings) {
		super(baseUrl, 'https://accounts.zoho.com/oauth/v2/token', env);
		this.tokenUrl = 'https://accounts.zoho.com/oauth/v2/token';
		this.authUrl = 'https://accounts.zoho.com/oauth/v2/auth';
		this.redirectUrl = env.ZOHO_REDIRECT_URL;
	}

	refreshToken() {
		const url = this.UrlBuilder('refresh');
		return this.post({}, url.toString());
	}

	UrlBuilder(type: string, params: Record<string, string> = {}) {
		let url: string;
		let validParams: TokenParams | AuthParams | RefreshParams;
		let queryParams: URLSearchParams;

		switch (type) {
			case 'token':
				validParams = AuthParamsSchema.parse({
					...params,
					grant_type: 'authorization_code',
					client_id: this.env.ZOHO_CLIENT_ID,
					client_secret: this.env.ZOHO_CLIENT_SECRET,
					redirect_uri: this.redirectUrl,
				});
				queryParams = new URLSearchParams(validParams as Record<string, string>);
				url = this.tokenUrl;
				break;
			case 'auth':
				validParams = TokenParamsSchema.parse({
					...params,
					client_id: this.env.ZOHO_CLIENT_ID,
					redirect_uri: this.redirectUrl,
				});
				queryParams = new URLSearchParams(validParams as Record<string, string>);
				url = this.authUrl;
				break;
			case 'refresh':
				validParams = RefreshParamsSchema.parse({
					...params,
					grant_type: 'refresh_token',
					client_id: this.env.ZOHO_CLIENT_ID,
					client_secret: this.env.ZOHO_CLIENT_SECRET,
					refresh_token: this.env.ZOHO_REFRESH_TOKEN,
				});
				queryParams = new URLSearchParams(validParams as Record<string, string>);
				url = this.tokenUrl;
				break;
			default:
				throw new Error('type not found');
		}

		return new URL(`${url}?${queryParams}`);
	}
}
