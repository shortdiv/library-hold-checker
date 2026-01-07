import { Hono } from 'hono';
import { checkForLibraryHolds } from './lib/emailChecker';
import { buildOauthUrl, getToken } from './lib/auth';

export type Bindings = {
	ZOHO_ACCESS_TOKEN: string;
	ZOHO_REFRESH_TOKEN: string;
	ZOHO_CLIENT_ID: string;
	ZOHO_CLIENT_SECRET: string;
	ZOHO_EMAIL: string;
	PROCESSED_EMAILS: KVNamespace;
};

const app = new Hono<{ Bindings: Bindings }>();

app.get('/', (c) => {
	return c.json({ message: 'Library hold checker is running!' });
});

app.get('/token', (c) => {
	const authUrl = buildOauthUrl(c.env);

	return c.redirect(authUrl.href);
});

app.get('/oauth/callback', async (c) => {
	const url = new URL(c.req.url);
	const code = url.searchParams.get('code');

	if (!code) return c.json({ message: 'There was an error retrieving the code' });

	try {
		const response = await getToken(c.env, code);
		const data = await response.json();
		return c.json(data);
	} catch (err) {
		return c.json({
			message: `There was an error of ${err}`,
		});
	}
});

// Manual trigger endpoint for testing
app.post('/check', (c) => {
	try {
		/* await checkForLibraryHolds(c.env); */
		return c.json({ success: true, message: 'Check completed' });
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
