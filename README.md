# Kavya Enterprises website
Next.js website concept for footwear and EVA product categories.

## Run
Install Node.js LTS, then run:
- `npm install`
- `npm run dev`
- open http://localhost:3000

## Deploy
Push this folder to GitHub, then in Vercel choose Add New -> Project -> Import Git Repository -> Deploy.

## Before publishing
1. Connect the enquiry form to Google Sheets (see below).
2. Replace the AI-generated photos and drawings in `public/images` with real product and factory photos.
3. Verify product categories, descriptions, specifications, capacity, certifications and company details. Categories shown are draft suggestions, not verified catalogue claims.
4. Floating chat is a scripted demo, not a live generative AI. Connect a secure server-side AI API before calling it a live AI assistant.

## Enquiries to Google Sheets
The form posts to `/api/enquiry`, which validates the data and appends a row to a Google Sheet through an Apps Script web app.

1. Create a Google Sheet. In row 1 add the headers: `Timestamp | Name | Company | Email | Phone | Product | Requirement`.
2. Open Extensions -> Apps Script, replace the code with the script below and save:

```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow([
    d.timestamp, d.name, d.company, d.email, d.phone, d.product, d.message,
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Click Deploy -> New deployment -> type Web app. Set Execute as: Me, Who has access: Anyone. Authorize, then copy the Web app URL (ends in `/exec`).
4. In Vercel project settings (or v0 Vars), add `GOOGLE_SHEET_WEBHOOK_URL` with that URL. Keep it private; it is only used on the server.
5. If you edit the script later, use Deploy -> Manage deployments -> Edit -> New version so the same URL picks up the change.
