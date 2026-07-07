import { google } from 'googleapis';

const required = [
	'GOOGLE_SHEETS_SPREADSHEET_ID',
	'GOOGLE_SHEETS_CLIENT_EMAIL',
	'GOOGLE_SHEETS_PRIVATE_KEY'
];

const missing = required.filter((name) => !process.env[name]);

if (missing.length > 0) {
	console.error(`Missing environment variables: ${missing.join(', ')}`);
	process.exit(1);
}

const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
const clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY.replace(/\\n/g, '\n');
const sheetName = process.env.GOOGLE_SHEETS_SHEET_NAME || 'Responses';

const auth = new google.auth.JWT({
	email: clientEmail,
	key: privateKey,
	scopes: ['https://www.googleapis.com/auth/spreadsheets']
});

try {
	const sheets = google.sheets({ version: 'v4', auth });
	const spreadsheet = await sheets.spreadsheets.get({
		spreadsheetId,
		fields: 'spreadsheetId,properties.title,sheets.properties.title'
	});

	const availableSheets =
		spreadsheet.data.sheets?.map((sheet) => sheet.properties?.title).filter(Boolean) || [];

	console.log(`Connected to spreadsheet: ${spreadsheet.data.properties?.title || spreadsheetId}`);
	console.log(`Configured sheet tab: ${sheetName}`);
	console.log(`Available sheet tabs: ${availableSheets.join(', ') || '(none)'}`);

	if (!availableSheets.includes(sheetName)) {
		console.error(`Sheet tab not found: ${sheetName}`);
		process.exit(1);
	}

	console.log('Google Sheets configuration looks valid.');
} catch (error) {
	const status = error?.response?.status;
	const message = error?.response?.data?.error?.message || error?.message || 'Unknown error';

	console.error(`Google Sheets check failed${status ? ` (${status})` : ''}: ${message}`);
	process.exit(1);
}
