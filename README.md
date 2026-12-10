# Kurikira website and dashboard

React + TypeScript dashboard for the NGOGA Digitals Instagram comment-to-DM service. This frontend connects to the NestJS backend in `kurikira_bn`. It never receives the Meta app secret or Instagram access token.

The public landing page is at `/` and the workspace is at `/app`. The privacy policy, terms, and data deletion instructions live in standalone HTML at `/privacy/`, `/terms/`, and `/data-deletion/`. Edit their source files under `public/`. The legal text is readable without JavaScript, a login, or backend access. The support form opens a prefilled email draft to `info@ngogadigitals.com` without submitting to a server.

## Where to find code

- `src/main.tsx` selects the public site or the signed-in workspace. `src/app/` handles workspace navigation, session state, and global styles.
- `src/features/` groups screens and API calls by feature. Start in `billing/` for client and admin payments, `campaigns/` for campaign setup, `instagram/` for account and Reel access, or `auth/` for sign-in and account recovery. Activity, overview, analytics, leads, qualification, notifications, profile, and user administration each have their own folder.
- `src/shared/http.ts` handles requests, session cookies, and concurrent read deduplication. `src/site/` contains the public landing page and its styles. `public/` contains assets and standalone legal pages.

## Local setup

1. In the backend repository, configure PostgreSQL, run `npm run db:push`, and start the backend with `npm run dev`.
2. In this repository, run:

   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```

3. Open `http://localhost:5173` for the public site, then go to `/app` to register with an email address and a password of at least 12 characters. Connect an Instagram professional account through Meta. If Meta grants access but does not list the account, enter its numeric professional account ID from Meta's API setup in the dashboard. The backend verifies that the granted token can read that ID. Keep the backend running on `http://localhost:3000`.

The dashboard lists Reels from each connected account, lets users create, edit, pause, and delete campaigns with confirmation, configure an optional public comment reply after a successful DM, and shows recent comment results. `SENDING` and `UNCERTAIN` results are shown for manual review; the frontend does not retry them. Meta credentials stay on the backend.

Meta OAuth needs `META_APP_ID`, `META_LOGIN_CONFIG_ID`, `META_OAUTH_REDIRECT_URI`, and `TOKEN_ENCRYPTION_KEY` in the backend `.env`. Register the exact HTTPS callback URL in Meta's Unified Login setup. See the backend README for details.

## Deployment

Build with `npm run build` and serve `dist/` at `https://www.kurikira.com`. Set `VITE_API_BASE_URL=https://api.kurikira.com` at build time. Deploy the backend separately at that API origin, set `FRONTEND_ORIGIN=https://www.kurikira.com`, and use HTTPS so the admin session cookie is secure. Point Meta's webhook callback to `https://api.kurikira.com/webhooks/instagram` when that backend is live. Until then, the dev tunnel remains the webhook callback.

### AWS Amplify Hosting

Set the build artifact directory to `dist`. In **Hosting → Rewrites and redirects → Manage redirects**, use these rules in order. Replace any earlier rule that matches one of these paths. If a broader SPA fallback is needed for other routes, place it below these rules and exclude real files such as the legal `index.html` files, `/robots.txt`, stylesheets, scripts, and images. The routes in this repository only need the rules below.

```json
[
  { "source": "/privacy", "target": "/privacy/index.html", "status": "200", "condition": null },
  { "source": "/privacy/", "target": "/privacy/index.html", "status": "200", "condition": null },
  { "source": "/terms", "target": "/terms/index.html", "status": "200", "condition": null },
  { "source": "/terms/", "target": "/terms/index.html", "status": "200", "condition": null },
  { "source": "/data-deletion", "target": "/data-deletion/index.html", "status": "200", "condition": null },
  { "source": "/data-deletion/", "target": "/data-deletion/index.html", "status": "200", "condition": null },
  { "source": "/app", "target": "/index.html", "status": "200", "condition": null },
  { "source": "/app/", "target": "/index.html", "status": "200", "condition": null },
  { "source": "/affiliates", "target": "/index.html", "status": "200", "condition": null },
  { "source": "/affiliates/", "target": "/index.html", "status": "200", "condition": null }
]
```

Use internal `200` rewrites for `/app` and `/affiliates` so the path and OAuth or referral parameters stay in the browser URL. See the [Amplify Hosting rewrite documentation](https://docs.aws.amazon.com/amplify/hosting/userguide/redirects.html).

### S3 and CloudFront

Upload the contents of `dist/` to the origin prefix served by the distribution. Set the CloudFront default root object to `index.html`. Keep the existing origin access controls. Ensure HTML is served as `text/html`, CSS as `text/css`, and `robots.txt` as `text/plain`.

Publish the function below with CloudFront Functions runtime 2.0 and associate it with the **viewer request** event on the cache behavior serving these paths. If that behavior already has a viewer-request function, merge these exact matches ahead of any general SPA fallback. These matches work with an S3 REST or website origin and preserve the browser URL and query string. Serve explicit file URLs directly. Keep unknown URLs as errors.

```js
function handler(event) {
  var request = event.request;

  switch (request.uri) {
    case '/privacy':
    case '/privacy/':
      request.uri = '/privacy/index.html';
      break;
    case '/terms':
    case '/terms/':
      request.uri = '/terms/index.html';
      break;
    case '/data-deletion':
    case '/data-deletion/':
      request.uri = '/data-deletion/index.html';
      break;
    case '/app':
    case '/app/':
    case '/affiliates':
    case '/affiliates/':
      request.uri = '/index.html';
      break;
  }

  return request;
}
```

After the distribution update, invalidate previously cached responses for the changed viewer paths and their target objects. See the [CloudFront viewer-request event documentation](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/functions-event-structure.html).

### Verify the public URLs before publishing in Meta

Check both slash variants of each legal path, the explicit `index.html` URLs, and `/robots.txt` using `GET` and `HEAD` with a normal user agent and `facebookexternalhit/1.1`. Confirm that the canonical legal URLs return `200` and the raw HTML contains the full text. Check that `/app?rewrite-check=1` serves the workspace shell with a `200` response and keeps the query string in the address bar. The robots file asks crawlers to skip the workspace. Authentication still controls workspace access.

| Meta App Settings field | URL |
| --- | --- |
| Privacy Policy URL | `https://www.kurikira.com/privacy/` |
| Terms of Service URL, if shown | `https://www.kurikira.com/terms/` |
| User Data Deletion → Data Deletion Instructions URL | `https://www.kurikira.com/data-deletion/` |

Shared inbox, DM keyword automation, password reset, and team roles remain future work.

## Admin and client access

Client users manage their own workspace. Administrators also see **Users & clients**, where they can add and edit users, change Client/Admin roles, reset passwords, and suspend/reactivate access. Role and access changes require confirmation. Suspending access signs the user out; it does not stop existing campaigns. Public signup always creates a Client account. Administrative permissions are enforced by the backend, not just by hiding navigation.

## Analytics and leads

**Analytics** shows matching comments, DMs accepted by Meta, public replies, tracked clicks, distinct leads, and manually marked customers. Filter by campaign and 7/30/90 days or all time; explore daily activity by mouse or keyboard. **View analytics** on a campaign opens its report. **Manage leads** and campaign lead counts open the corresponding lead list.

**Leads** captures contacts from matching comments, with campaign/stage filters, search, pagination, recent comment history, and editable name, email, phone, notes, and New/Contacted/Customer/Lost stages. Lead details can be bookmarked. Updates stay within the signed-in workspace. Existing identifiable matched contacts are imported by the backend schema update. Click tracking starts with newly sent messages; it cannot reconstruct old clicks. Configure the backend’s public API URL so tracked links are reachable from Instagram.

## Questionnaires in Instagram DMs

In a campaign, enable **Ask questions in Instagram DMs**. The property-viewing template covers budget, location, bedrooms and visit time; edit, reorder or add up to ten questions with text, number or multiple-choice answers. Use **Enable message replies** for that Instagram account, then save the campaign. New campaigns can be saved paused while setup is completed.

The opening DM includes the first question. Each recipient reply is saved to the lead before the next question is sent. The completion message includes the campaign link. Open a lead to view saved answers, progress, or stop the questionnaire. STOP/CANCEL replies also stop it. Existing sessions keep their original question order after edits. Instagram’s message webhook setup is required; live conversations should be tested from a second Instagram account before launch.

Production Meta OAuth returns go to `https://www.kurikira.com/app`. In Amplify, build with `VITE_API_BASE_URL=https://api.kurikira.com`. The production build falls back to that API domain if the variable is unset; local development still defaults to `http://localhost:3000`.
