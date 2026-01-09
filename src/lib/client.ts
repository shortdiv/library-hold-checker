import type { Bindings } from '../index';

export default class Client {
	baseUrl: string;
	authRefreshUrl: string;
	env: Bindings;

	constructor(baseUrl: string, refreshUrl: string, env: Bindings) {
		this.baseUrl = baseUrl;
		this.authRefreshUrl = refreshUrl;
		this.env = env;
	}

	protected getAuthHeaders(): Record<string, string> {
		return {};
	}

	protected async refreshAuth(): Promise<void> {
		throw new Error('refreshAuth not implemented');
	}

	private async handleResponse(response: Response): Promise<Response> {
		if (!response.ok) {
			const body = await response.text();
			switch (response.status) {
				case 400:
					throw new Error(`Bad Request: ${body}`);
				default:
					throw new Error(`HTTP ${response.status}: ${body}`);
			}
		}
		return await response.json();
	}

	async get(params?: Record<string, string>, url: string = this.baseUrl, headers?: Record<string, string>): Promise<Response> {
		const fullUrl = new URL(url);

		if (params) {
			Object.entries(params).forEach(([key, value]) => {
				fullUrl.searchParams.set(key, value);
			});
		}

		const doFetch = () =>
			fetch(fullUrl.href, {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					...this.getAuthHeaders(),
					...headers,
				},
			});

		let response = await doFetch();
		if (response.status === 401) {
			await this.refreshAuth();
			response = await doFetch();
		}
		return this.handleResponse(response);
	}

	async post(body?: Record<string, any>, url: string = this.baseUrl, headers?: Record<string, string>): Promise<Response> {
		let contentType = 'application/json';

		const doFetch = () =>
			fetch(url, {
				method: 'POST',
				headers: {
					'Content-Type': contentType,
					...this.getAuthHeaders(),
					...headers,
				},
				body: body ? JSON.stringify(body) : undefined,
			});

		let response = await doFetch();
		if (response.status === 401) {
			await this.refreshAuth();
			response = await doFetch();
		}
		return this.handleResponse(response);
	}

	async put(body?: Record<string, any>, url: string = this.baseUrl, headers?: Record<string, string>): Promise<Response> {
		const doFetch = () =>
			fetch(url, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					...this.getAuthHeaders(),
					...headers,
				},
				body: body ? JSON.stringify(body) : undefined,
			});

		let response = await doFetch();
		if (response.status === 401) {
			await this.refreshAuth();
			response = await doFetch();
		}
		return this.handleResponse(response);
	}
}
