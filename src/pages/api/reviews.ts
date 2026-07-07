import type { APIRoute } from 'astro';
import { google } from 'googleapis';

export const prerender = false;

const allowedSatisfaction = new Set(['happy', 'normal', 'sad']);
const maxReviewLength = 1000;
const maxDeviceIdLength = 100;

function jsonResponse(body: Record<string, unknown>, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'Content-Type': 'application/json'
		}
	});
}

export const POST: APIRoute = async ({ request }) => {
	try {
		const body = await request.json();
		const satisfaction = String(body.satisfaction || '').toLowerCase();
		const review = String(body.review || '').trim().slice(0, maxReviewLength);
		const deviceId = String(body.deviceId || '').trim().slice(0, maxDeviceIdLength);

		if (!allowedSatisfaction.has(satisfaction)) {
			return jsonResponse({ error: 'Invalid satisfaction value' }, 400);
		}

		const spreadsheetId = import.meta.env.GOOGLE_SHEETS_SPREADSHEET_ID;
		const clientEmail = import.meta.env.GOOGLE_SHEETS_CLIENT_EMAIL;
		const privateKey = import.meta.env.GOOGLE_SHEETS_PRIVATE_KEY?.replace(/\\n/g, '\n');
		const sheetName = import.meta.env.GOOGLE_SHEETS_SHEET_NAME || 'Responses';

		if (!spreadsheetId || !clientEmail || !privateKey) {
			return jsonResponse({ error: 'Spreadsheet configuration missing' }, 500);
		}

		const auth = new google.auth.JWT({
			email: clientEmail,
			key: privateKey,
			scopes: ['https://www.googleapis.com/auth/spreadsheets']
		});

		const sheets = google.sheets({ version: 'v4', auth });

		await sheets.spreadsheets.values.append({
			spreadsheetId,
			range: `${sheetName}!A:E`,
			valueInputOption: 'USER_ENTERED',
			requestBody: {
				values: [
					[
						new Date().toISOString(),
						satisfaction,
						review,
						deviceId,
						request.headers.get('user-agent') || ''
					]
				]
			}
		});

		return jsonResponse({ ok: true });
	} catch (error) {
		const status = error?.response?.status;
		const googleMessage = error?.response?.data?.error?.message;
		console.error('Failed to save review to Google Sheets', {
			status,
			message: googleMessage || error?.message || 'Unknown error'
		});
		return jsonResponse({ error: 'Failed to save review' }, 500);
	}
};
