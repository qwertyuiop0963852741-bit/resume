# Personal Portfolio Website + AI Customer Service

A static personal introduction website ready for **GitHub Pages**, paired with a **Google Apps Script** serverless backend calling **OpenRouter (`anthropic/claude-haiku-5.5`)** with reasoning enabled and multi-turn `reasoning_details` preservation.

## Files Included

- `index.html` — Responsive personal portfolio page + floating AI Customer Service chat widget.
- `styles.css` — Modern editorial styling for the site and chat drawer.
- `app.js` — Front-end chat logic, multi-turn `reasoning_details` preservation, Demo Mode fallback, and `GAS_WEB_APP_URL` configuration.
- `google-apps-script/Code.gs` — Google Apps Script backend code ready to copy & paste.

## Step 1: Set Up the Google Apps Script Backend

1. Go to [script.google.com](https://script.google.com) and click **New project**.
2. Delete the starter code and paste the entire contents of `google-apps-script/Code.gs`.
3. Paste your OpenRouter API key into `OPENROUTER_API_KEY` near the top of `Code.gs` (or add a Script Property named `OPENROUTER_API_KEY` under **Project Settings → Script Properties**).
4. *(Optional)* Run `testOpenRouterConnection` in the editor to confirm OpenRouter responds.
5. Click **Deploy → New deployment**:
   - Select type: **Web app**
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
6. Click **Deploy**, authorize when prompted, and copy the **Web app URL** (ending in `/exec`).

> **Note:** Whenever you edit `Code.gs` later, choose **Deploy → Manage deployments → Edit (pencil icon) → New version** so your `/exec` URL stays active with the latest changes.

## Step 2: Connect Front End & Publish on GitHub Pages

1. Open `app.js` and replace `"YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL"` in `GAS_WEB_APP_URL` with your `/exec` URL.
   *(You can also test the URL directly in the browser by clicking the **⚙** icon inside the chat widget.)*
2. Upload `index.html`, `styles.css`, and `app.js` to your GitHub repository (do **not** commit your OpenRouter API key — that stays safely inside Google Apps Script).
3. In your GitHub repository, open **Settings → Pages**, select your branch (e.g., `main` / `/ (root)`), and save.

## Step 3: Replace Simulated Info With Your Real Profile

The current content introduces a simulated persona (**Alex Chen**). When ready, update:
- `index.html` (visible bio, skills, experience, projects, and contact links)
- `app.js` (`PROFILE_KNOWLEDGE`, used by Demo Mode)
- `google-apps-script/Code.gs` (`PROFILE_SYSTEM_PROMPT`, used by Claude Haiku so the AI answers accurately about you)
