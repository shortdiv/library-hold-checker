import { z } from 'zod';
import Client from './client';
import type { Bindings } from '../types';

const RefreshParamsSchema = z.object({
	grant_type: z.string().optional(),
	client_id: z.string().optional(),
	client_secret: z.string().optional(),
	refresh_token: z.string().optional(),
});

type RefreshParams = z.infer<typeof RefreshParamsSchema>;

export class ZohoMailClient extends Client {
	mailUrl: string;
	private accessToken: string;

	constructor(baseUrl: string, env: Bindings) {
		super(baseUrl, 'https://accounts.zoho.com/oauth/v2/token', env);
		this.mailUrl = `https://mail.zoho.com/api/accounts/${this.env.ZOHO_ACCOUNT_ID}/messages`;
		this.accessToken = this.env.ZOHO_ACCESS_TOKEN;
	}

	protected getAuthHeaders(): Record<string, string> {
		return {
			Authorization: `Zoho-oauthtoken ${this.accessToken}`,
		};
	}

	protected async refreshAuth(): Promise<void> {
		const params = new URLSearchParams();
		params.append('refresh_token', this.env.ZOHO_REFRESH_TOKEN);
		params.append('client_id', this.env.ZOHO_CLIENT_ID);
		params.append('client_secret', this.env.ZOHO_CLIENT_SECRET);
		params.append('grant_type', 'refresh_token');

		const response = await fetch(this.authRefreshUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: params,
		});

		if (!response.ok) {
			const body = await response.text();
			throw new Error(`Failed to refresh token: ${body}`);
		}

		const data = (await response.json()) as { access_token: string };
		this.accessToken = data.access_token;
	}

	async getAllMail() {
		try {
			return await this.get({ folderId: this.env.ZOHO_FOLDER_ID }, `${this.mailUrl}/view`);
		} catch (err) {
			throw new Error(JSON.stringify(err));
		}
	}

	async getFilteredMail(searchKey: string) {
		const searchTerms = searchKey
			.split(' ')
			.map((key) => `entire:${key}`)
			.join('::');
		try {
			return await this.get({ searchKey: searchTerms }, `${this.mailUrl}/search`);
		} catch (err) {
			throw new Error(JSON.stringify(err));
		}
	}
}
