/**
 * Google Sheet receiver for partners who use their own CRM.
 * Setup (once per partner sheet):
 *  1. Create a Google Sheet, then Extensions > Apps Script, paste this file, Save.
 *  2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *  3. Copy the Web app URL into the Cloudflare project's SHEET_WEBHOOK_URL variable.
 *  4. Share the sheet with the partner. They connect their own automation (Zapier, Make, their CRM) to new rows.
 */
const COLUMNS = ['submitted_at', 'first_name', 'last_name', 'email', 'phone', 'revenue', 'source', 'page_url',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
    const d = JSON.parse(e.postData.contents);
    sheet.appendRow(COLUMNS.map(k => d[k] || ''));
    return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
