# Service Satisfaction Website Plan and Deployment Guide

## 1. Product Goal

Build a tablet-friendly service satisfaction website where customers can:

1. Select a satisfaction level: `Happy`, `Normal`, or `Sad`.
2. Write an optional or required review message.
3. Submit feedback.
4. Store each response in a spreadsheet database.

The app will use:

- Astro for the frontend.
- PWA support so the website can be installed on a tablet home screen.
- Google Sheets as the lightweight database.
- A server-side API endpoint to write feedback securely to the spreadsheet.

Current implementation files:

- `src/pages/index.astro`: tablet feedback UI.
- `src/pages/thank-you.astro`: thank-you screen that returns to the review page after 5 seconds.
- `src/pages/api/reviews.ts`: Google Sheets append API.
- `astro.config.mjs`: Astro server output, Node adapter, and PWA manifest.
- `public/favicon.svg` and `public/favicon.ico`: browser tab message icon.
- `public/app-icon.svg` and `public/icons/`: installable PWA message icons.
- `.env.example`: environment variable template.

## 2. Recommended Architecture

```text
Tablet Browser / Installed PWA
        |
        v
Astro UI
        |
        v
Astro API Route: /api/reviews
        |
        v
Google Sheets API
        |
        v
Google Spreadsheet
```

Important security rule:

- Never call the Google Sheets API directly from browser code with private credentials.
- Store Google service account credentials only on the server or deployment platform environment variables.

## 3. User Flow

1. Customer opens the installed tablet app.
2. Customer taps one satisfaction option:
   - Happy
   - Normal
   - Sad
3. Review text area appears or stays visible.
4. Customer writes feedback.
5. Customer taps submit.
6. App sends data to `/api/reviews`.
7. API validates the request.
8. API appends a new row to Google Sheets.
9. App redirects to `/thank-you`.
10. Thank-you page waits 5 seconds.
11. App returns to the review page at `/`.

## 4. Data Model

Recommended spreadsheet columns:

| Column | Description | Example |
| --- | --- | --- |
| Timestamp | Submission time from server | `2026-07-07T10:30:00.000Z` |
| Satisfaction | Selected rating | `happy` |
| Review | Written customer review | `Very fast service` |
| Device ID | Optional tablet/location identifier | `front-desk-01` |
| User Agent | Optional browser/device info | `Mozilla/5.0...` |

Recommended satisfaction values:

- `happy`
- `normal`
- `sad`

## 5. Project Setup Plan

### Phase 1: Astro App

Create the Astro project:

```bash
npm create astro@latest
```

Recommended choices:

- Template: Empty or minimal starter.
- TypeScript: Yes.
- Install dependencies: Yes.
- Initialize git: Yes, if this is a new project.

Install PWA integration:

```bash
npm install @vite-pwa/astro
```

Install server/API dependencies:

```bash
npm install googleapis @astrojs/node
```

### Phase 2: PWA Setup

Configure `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import VitePWA from '@vite-pwa/astro';

export default defineConfig({
  output: 'server',
  adapter: node({
    mode: 'standalone'
  }),
  integrations: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Service Satisfaction',
        short_name: 'Satisfaction',
        description: 'Tablet feedback app for service satisfaction reviews.',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/app-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        navigateFallback: '/'
      }
    })
  ]
});
```

Create these icon files:

```text
public/app-icon.svg
public/favicon.svg
public/favicon.ico
public/icons/icon-192.png
public/icons/icon-512.png
```

### Phase 3: Feedback UI

Recommended page:

```text
src/pages/index.astro
```

Recommended UI requirements:

- Large touch targets for tablet use.
- Three clear emotion buttons.
- Review text box with readable font size.
- Submit button disabled while saving.
- Success screen after submission.
- Error state if network or spreadsheet write fails.
- Optional device/location label for multi-tablet deployments.

### Phase 4: API Route

Recommended endpoint:

```text
src/pages/api/reviews.ts
```

Responsibilities:

- Accept only `POST`.
- Validate satisfaction value.
- Sanitize and length-limit review text.
- Add server timestamp.
- Append row to Google Sheets.
- Return JSON success or error response.

Recommended validation:

- `satisfaction` must be one of `happy`, `normal`, `sad`.
- `review` should be limited, for example, to 1000 characters.
- Reject empty review only if the business requires written feedback.

## 6. Google Spreadsheet Setup

### Step 1: Create Spreadsheet

1. Open [Google Sheets](https://docs.google.com/spreadsheets/).
2. Create a new spreadsheet.
3. Name it, for example:

```text
Service Satisfaction Responses
```

4. Rename the first sheet tab:

```text
Responses
```

5. Add this header row:

```text
Timestamp | Satisfaction | Review | Device ID | User Agent
```

### Step 2: Copy Spreadsheet ID

From the spreadsheet URL:

```text
https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit
```

Copy the `SPREADSHEET_ID`.

Example:

```text
1AbCdEfGhIjKlMnOpQrStUvWxYz1234567890
```

### Step 3: Create Google Cloud Project

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project, for example:

```text
service-satisfaction
```

3. Open `APIs & Services`.
4. Enable:

```text
Google Sheets API
```

### Step 4: Create Service Account

1. In Google Cloud Console, open `IAM & Admin`.
2. Open `Service Accounts`.
3. Create a service account:

```text
service-satisfaction-writer
```

4. Grant no broad project role unless required by your organization policy.
5. Create a JSON key for the service account.
6. Download the JSON key.

### Step 5: Share Spreadsheet With Service Account

1. Open the downloaded JSON key.
2. Find `client_email`.
3. It will look like:

```text
service-satisfaction-writer@project-id.iam.gserviceaccount.com
```

4. Open the spreadsheet.
5. Click `Share`.
6. Share the spreadsheet with the service account email.
7. Give it `Editor` access.

Without this step, the API will authenticate successfully but fail to write to the spreadsheet.

## 7. Environment Variables

Use these environment variables:

```bash
GOOGLE_SHEETS_SPREADSHEET_ID="your_spreadsheet_id"
GOOGLE_SHEETS_CLIENT_EMAIL="service-account@project-id.iam.gserviceaccount.com"
GOOGLE_SHEETS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEETS_SHEET_NAME="Responses"
PUBLIC_DEVICE_ID="front-desk-01"
```

Notes:

- `PUBLIC_DEVICE_ID` is safe to expose to browser code because it is not secret.
- `GOOGLE_SHEETS_PRIVATE_KEY` must stay private.
- Some deployment platforms require replacing escaped newlines with real newlines in the private key.
- In code, you may need:

```js
privateKey.replace(/\\n/g, '\n')
```

## 8. Example API Implementation Shape

This is the recommended structure for `src/pages/api/reviews.ts`:

```ts
import type { APIRoute } from 'astro';
import { google } from 'googleapis';

const allowedSatisfaction = new Set(['happy', 'normal', 'sad']);

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const satisfaction = String(body.satisfaction || '').toLowerCase();
    const review = String(body.review || '').trim().slice(0, 1000);
    const deviceId = String(body.deviceId || '').trim().slice(0, 100);

    if (!allowedSatisfaction.has(satisfaction)) {
      return new Response(JSON.stringify({ error: 'Invalid satisfaction value' }), {
        status: 400
      });
    }

    const spreadsheetId = import.meta.env.GOOGLE_SHEETS_SPREADSHEET_ID;
    const clientEmail = import.meta.env.GOOGLE_SHEETS_CLIENT_EMAIL;
    const privateKey = import.meta.env.GOOGLE_SHEETS_PRIVATE_KEY?.replace(/\\n/g, '\n');
    const sheetName = import.meta.env.GOOGLE_SHEETS_SHEET_NAME || 'Responses';

    if (!spreadsheetId || !clientEmail || !privateKey) {
      return new Response(JSON.stringify({ error: 'Spreadsheet configuration missing' }), {
        status: 500
      });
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

    return new Response(JSON.stringify({ ok: true }), {
      status: 200
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to save review' }), {
      status: 500
    });
  }
};
```

## 9. Local Development

Create `.env`:

```bash
GOOGLE_SHEETS_SPREADSHEET_ID="your_spreadsheet_id"
GOOGLE_SHEETS_CLIENT_EMAIL="service-account@project-id.iam.gserviceaccount.com"
GOOGLE_SHEETS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEETS_SHEET_NAME="Responses"
PUBLIC_DEVICE_ID="local-tablet"
```

Run development server:

```bash
npm run dev
```

This project was created with pnpm, so you can also run:

```bash
pnpm dev
```

Open:

```text
http://localhost:4321
```

Test submission:

1. Select a satisfaction option.
2. Write a review.
3. Submit.
4. Confirm a new row appears in Google Sheets.

You can also validate Google Sheets access from the terminal:

```bash
pnpm check:sheets
```

If this returns `403 The caller does not have permission`, share the spreadsheet with the exact service account email from `GOOGLE_SHEETS_CLIENT_EMAIL` and give it `Editor` access.

## 10. Deployment Options

Recommended simple options:

- Vercel
- Netlify
- Cloudflare Pages with server-side function support
- A small VPS running Node.js

Because this app needs a private Google Sheets credential, deploy it somewhere that supports server-side environment variables and API routes.

## 11. Deploy to Vercel

### Step 1: Install Adapter

```bash
npm install @astrojs/vercel
```

### Step 2: Configure Astro

Update `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel/serverless';
import VitePWA from '@vite-pwa/astro';

export default defineConfig({
  output: 'server',
  adapter: vercel(),
  integrations: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Service Satisfaction',
        short_name: 'Satisfaction',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
});
```

### Step 3: Add Environment Variables

In Vercel project settings, add:

```text
GOOGLE_SHEETS_SPREADSHEET_ID
GOOGLE_SHEETS_CLIENT_EMAIL
GOOGLE_SHEETS_PRIVATE_KEY
GOOGLE_SHEETS_SHEET_NAME
PUBLIC_DEVICE_ID
```

### Step 4: Deploy

```bash
vercel
```

Or connect the repository to Vercel and deploy from Git.

## 12. Deploy to Netlify

### Step 1: Install Adapter

```bash
npm install @astrojs/netlify
```

### Step 2: Configure Astro

```js
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import VitePWA from '@vite-pwa/astro';

export default defineConfig({
  output: 'server',
  adapter: netlify(),
  integrations: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Service Satisfaction',
        short_name: 'Satisfaction',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
});
```

### Step 3: Add Environment Variables

In Netlify site settings, add the same environment variables listed above.

### Step 4: Build Settings

Use:

```text
Build command: npm run build
Publish directory: dist
```

## 13. Tablet Installation

### Android Tablet / Chrome

1. Open the deployed website in Chrome.
2. Tap the browser menu.
3. Tap `Add to Home screen` or `Install app`.
4. Open the app from the home screen.
5. Confirm it opens in standalone mode.

### iPad / Safari

1. Open the deployed website in Safari.
2. Tap the share button.
3. Tap `Add to Home Screen`.
4. Open the app from the home screen.

Important iPad note:

- iOS PWA behavior can be stricter than Android.
- Test the app after deployment on the actual tablet model.

## 14. Offline Behavior

Recommended first version:

- The app shell can load as a PWA.
- Feedback submission requires internet.
- If offline, show a clear error and ask the customer or staff to try again.

Possible future improvement:

- Store submissions locally when offline.
- Sync pending reviews when the tablet reconnects.

This future improvement needs careful duplicate handling so the same review is not submitted multiple times.

## 15. Privacy and Security

Recommended safeguards:

- Do not collect customer names unless required.
- Do not collect phone numbers, emails, or sensitive personal data in the first version.
- Limit review length.
- Keep Google service account credentials out of the frontend.
- Add `.env` to `.gitignore`.
- Restrict spreadsheet sharing to the service account and trusted staff.
- Rotate service account keys if they are accidentally exposed.

## 16. Testing Checklist

Before going live:

- The app works on tablet screen size.
- Buttons are easy to tap.
- Text is readable from normal counter distance.
- Happy, normal, and sad submissions all save correctly.
- Review text saves correctly, including punctuation.
- Empty review behavior matches business rules.
- API fails gracefully if spreadsheet config is missing.
- Deployed environment variables are configured.
- Spreadsheet has correct sheet name and header row.
- Service account has editor access to the spreadsheet.
- PWA can be installed on the target tablet.
- App opens in standalone mode from the tablet home screen.

## 17. Suggested MVP Scope

Build these first:

- One tablet-optimized feedback screen.
- Three satisfaction options.
- Review text input.
- Submit and thank-you state.
- Google Sheets append integration.
- PWA installation support.
- Basic error state.

Defer these:

- Admin dashboard.
- Offline queue and background sync.
- Multi-language support.
- Advanced analytics charts.
- Authentication.

## 18. Future Enhancements

Possible next features:

- Dashboard page showing satisfaction counts.
- Daily export or automated report.
- Branch/location selector.
- QR code mode for customers using their own phone.
- Offline queue with sync status.
- Duplicate submission protection.
- Staff-only password-protected analytics page.
