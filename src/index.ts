import { Hono } from 'hono';
import { checkForLibraryHolds } from './lib/emailChecker';
import { OauthClient } from './lib/authClient';
import { ZohoMailClient } from './lib/zohoMailClient';

export type Bindings = {
	ZOHO_ACCOUNT_ID: string;
	ZOHO_FOLDER_ID: string;
	ZOHO_ACCESS_TOKEN: string;
	ZOHO_REFRESH_TOKEN: string;
	ZOHO_CLIENT_ID: string;
	ZOHO_CLIENT_SECRET: string;
	ZOHO_EMAIL: string;
	ZOHO_REDIRECT_URL: string;
	PROCESSED_EMAILS: KVNamespace;
};

type Variables = {
	oauthClient: OauthClient;
	zohoMailClient: ZohoMailClient;
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

app.use('*', async (c, next) => {
	c.set('oauthClient', new OauthClient('', c.env));
	c.set('zohoMailClient', new ZohoMailClient('', c.env));
	await next();
});

app.get('/', (c) => {
	return c.json({ message: 'Library hold checker is running!' });
});

app.get('/token', (c) => {
	const oauthClient = c.get('oauthClient');
	const authUrl = oauthClient.UrlBuilder('auth', {
		response_type: 'code',
		access_type: 'offline',
		scope:
			'ZohoMail.organization.accounts.ALL ZohoMail.accounts.ALL ZohoMail.folders.ALL ZohoMail.partner.organization.ALL ZohoMail.messages.ALL',
	});

	return c.redirect(authUrl.href);
});

app.get('/oauth/callback', async (c) => {
	const url = new URL(c.req.url);
	const code = url.searchParams.get('code');

	if (!code) return c.json({ message: 'There was an error retrieving the code' });

	const oauthClient = c.get('oauthClient');
	const fullTokenUrl = oauthClient.UrlBuilder('token', {
		scope:
			'ZohoMail.organization.accounts.ALL ZohoMail.accounts.ALL ZohoMail.folders.ALL ZohoMail.partner.organization.ALL ZohoMail.messages.ALL',
		code: code,
	});

	try {
		const response = await oauthClient.post({}, fullTokenUrl.toString());
		const data = await response.json();
		return c.json(data);
	} catch (err) {
		return c.json({
			message: `There was an error of ${err}`,
		});
	}
});

app.get('/token/refresh', async (c) => {
	const oauthClient = c.get('oauthClient');

	try {
		const refreshUrl = oauthClient.UrlBuilder('refresh', {});

		const response = await oauthClient.post({}, refreshUrl.toString());
		const data = await response.json();

		return c.json(data);
	} catch (err) {
		return c.json(
			{
				message: `Token refresh failed: ${err}`,
			},
			500,
		);
	}
});

// Manual trigger endpoint for testing
app.get('/check', async (c) => {
	const url = new URL(c.req.url);
	const terms = url.searchParams.get('terms') || '';
	console.log(terms);
	try {
		const zohoMailClient = c.get('zohoMailClient');
		const response = await zohoMailClient.getFilteredMail(terms);
		return c.json({ success: true, message: 'Check completed', data: JSON.stringify(response) });
	} catch (error) {
		return c.json({ success: false, error: String(error) }, 500);
	}
});

export default {
	// HTTP request handler
	fetch: app.fetch,

	// Cron trigger handler - runs on schedule
	async scheduled(event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) {
		console.log('Cron triggered at:', new Date(event.scheduledTime).toISOString());

		// Use waitUntil to ensure the async work completes
		ctx.waitUntil(checkForLibraryHolds(env));
	},
} satisfies ExportedHandler<Bindings>;
