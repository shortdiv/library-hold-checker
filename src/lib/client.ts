import type { Bindings } from '../index';

export default class Client {
	baseUrl: string;
	env: Bindings;

	constructor(baseUrl: string, env: Bindings) {
		this.baseUrl = baseUrl;
		this.env = env;
	}

	protected getAuthHeaders(): Record<string, string> {
		return {};
	}

	async get(params?: Record<string, string>, url: string = this.baseUrl, headers?: Record<string, string>): Promise<Response> {
		const fullUrl = new URL(url);

		if (params) {
			Object.entries(params).forEach(([key, value]) => {
				fullUrl.searchParams.set(key, value);
			});
		}

		return await fetch(fullUrl.href, {
			method: 'GET',
			headers: {
				'Content-Type': 'application/json',
				...this.getAuthHeaders(),
				...headers,
			},
		});
	}

	async post(
		body?: Record<string, any> | URLSearchParams,
		url: string = this.baseUrl,
		headers?: Record<string, string>,
	): Promise<Response> {
		let requestBody: string | URLSearchParams;
		let contentType = 'application/json';

		if (body instanceof URLSearchParams) {
			requestBody = body;
			contentType = 'application/x-www-form-urlencoded';
		} else if (body) {
			requestBody = JSON.stringify(body);
		} else {
			requestBody = '';
		}

		return await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': contentType,
				...this.getAuthHeaders(),
				...headers,
			},
			body: requestBody,
		});
	}

	async put(body?: Record<string, any>, url: string = this.baseUrl, headers?: Record<string, string>): Promise<Response> {
		return await fetch(url, {
			method: 'PUT',
			headers: {
				'Content-Type': 'application/json',
				...this.getAuthHeaders(),
				...headers,
			},
			body: body ? JSON.stringify(body) : undefined,
		});
	}
}
