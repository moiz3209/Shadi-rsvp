# Sakina & Mohammed — Shadi RSVP & Host Dashboard

A mobile-first wedding RSVP form and PIN-protected host dashboard designed for WhatsApp broadcast invitations and hosted on GitHub Pages with Google Sheets storage.

## Features
- **RSVP Form (`index.html`)**:
  - Displays event details (Thu, 31 Dec 2026 · 8:00 PM · Hadiqate Mufaddal, Begumwadi) and an expandable invitation card (`assets/invite.jpg`).
  - **Mardo** and **Bairo** `+ / -` steppers, plus a quick **"Imkan nathi"** button (records `0 Mardo, 0 Bairo` as Declined).
  - **Smart Name Suggestions**: Automatically activates on the Name field as soon as you upload/paste your 130-person broadcast list.
- **PIN-Protected Host Dashboard (`dashboard.html`)**:
  - Default PIN: `sakina1448` (configurable in `config.js`).
  - Live **Total Mardo**, **Total Bairo**, **Grand Total**, and **Response Progress Bar**.
  - **Searchable across all guests** (Attending, Imkan nathi, and Pending/Not Responded).
  - **Upload / Paste Guest List**: Paste your 130 broadcast names (or upload `.csv`/`.txt`) anytime to tally who hasn't responded yet.
  - **Manual Edit & CSV Export**: Update any guest's count if they reply on WhatsApp directly, or export the full tally as CSV.

---

## 2-Minute Google Sheets Setup

1. **Create a Google Sheet**:
   - Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet (e.g., `Sakina & Mohammed Shadi RSVP`).
   - Click **Share** (top right) and add **`shabib52@gmail.com`** as **Editor** so your father-in-law has direct access to the sheet too.
2. **Add the Apps Script**:
   - In the Google Sheet, open **Extensions → Apps Script**.
   - Delete any existing code in `Code.gs` and paste the entire contents of [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
   - Click **Save** (Ctrl/Cmd + S).
3. **Deploy as a Web App**:
   - Click **Deploy → New deployment**.
   - Select type: **Web app**.
   - Set **Execute as**: `Me`.
   - Set **Who has access**: `Anyone`.
   - Click **Deploy**, authorize permissions when prompted, and copy the **Web app URL** (ends in `/exec`).
4. **Connect to GitHub Pages**:
   - Open [`config.js`](config.js) and paste your Web App URL into `APPS_SCRIPT_URL: "YOUR_URL_HERE"`.
   - Commit and push to GitHub.
   - In your GitHub repo (`moiz3209/Shadi-rsvp`), go to **Settings → Pages**, set Source to **Deploy from a branch** (`main` / `/ (root)`), and save.

Your WhatsApp broadcast link will be:
`https://moiz3209.github.io/Shadi-rsvp/`

And your host dashboard will be:
`https://moiz3209.github.io/Shadi-rsvp/dashboard.html`
