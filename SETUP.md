# Partner landing pages on our Cloudflare

One Cloudflare Pages project per partner. Each folder here (`chad/`, `mayumi/`) is a complete project:

```
index.html             the landing page (native form, Meta Pixel loader)
functions/api/optin.js  receives the form, forwards to GHL / Sheet / Meta CAPI
functions/api/config.js gives the page the Pixel ID
```

The source for the functions and form script is in `shared/`. Rebuild both folders after editing with
`python shared/build.py "<path to partner-with-sai>"`.

## 1. Create the Pages project (our Cloudflare account)

Workers & Pages > Create > Pages > **Upload assets** is not enough, because uploads ignore `functions/`.
Use either:
- **Wrangler** (simplest): `npx wrangler pages deploy chad --project-name chad-constraint`
- or a GitHub repo connected to Pages, with the build output directory set to the partner folder.

## 2. Set the variables (Project > Settings > Variables and secrets)

| Variable | Chad | Mayumi | Notes |
|---|---|---|---|
| `GHL_WEBHOOK_URL` | his GHL inbound webhook | her GHL inbound webhook | see step 4 |
| `SHEET_WEBHOOK_URL` | (empty) | (empty) | only for partners on their own CRM |
| `META_PIXEL_ID` | his Pixel ID | her Pixel ID | public value |
| `META_CAPI_TOKEN` | Conversions API token | Conversions API token | set as **Secret** |
| `META_TEST_EVENT_CODE` | optional | optional | from Events Manager > Test events; remove after testing |
| `SOURCE_NAME` | `constraint-finder` | `energy-healer-workbook` | written on every lead |

## 3. Connect the partner's subdomain

Project > Custom domains > Set up a custom domain > enter e.g. `try.cbb.services`.
Cloudflare then shows the record the partner must add at their registrar, normally:

```
Type: CNAME   Name: try   Value: <project>.pages.dev
```

Send that to the partner (see `partner-dns-instructions.md`). The domain turns Active once the record resolves.

## 4. GHL side (partners in our GHL)

In the partner's sub-account: Automation > new workflow > trigger **Inbound Webhook**. Copy its URL into
`GHL_WEBHOOK_URL`, send one test lead from the live page so GHL learns the fields, then add the actions:
**Create/Update Contact** (map first_name, email), **Add Tag `cf-optin`**.
Then change the trigger of the existing email workflow from "Form submitted" to **Contact tag added = cf-optin**,
so it fires for leads from this page.

## 5. Partners with their own CRM

Make a Google Sheet, add `shared/google-sheet-receiver.gs` as its Apps Script, deploy as a web app, put the URL in
`SHEET_WEBHOOK_URL`, leave `GHL_WEBHOOK_URL` empty, and share the sheet with the partner.

## 6. Test

1. Put a `META_TEST_EVENT_CODE` in, open the live page, submit a test lead.
2. Check: contact in GHL (or row in the Sheet), PageView + Lead in Meta Events Manager > Test events,
   the Lead shows as both Browser and Server and is **deduplicated**.
3. Remove `META_TEST_EVENT_CODE`.

## 7. Mosongo and Andie (added 16 Dec 2026)

| | Mosongo | Andie |
|---|---|---|
| Folder | `mosongo/` | `andie/` |
| What it is | Static copy of his Kajabi page (same design), our form + tracking script (copied from the live Mayumi page) | Her Bolt.new quiz app copied as-is (built files), plus `shared/spa-tracking-snippet.js` in `index.html` |
| Leads go to | `SHEET_WEBHOOK_URL` for now (he uses Kajabi; GHL only if he confirms) | Her own Supabase, unchanged. The snippet also posts each sign-up to `/api/optin` for CAPI (+ Sheet if set) |
| `SOURCE_NAME` | `hidden-profit-scorecard` | `business-growth-quiz` |
| Lead event fires | on form submit | when the quiz captures first name + email (its `notify-new-contact` "start" call) |

Notes:
- `shared/optin.js` now also accepts optional `full_name`, `phone`, `revenue` (Mosongo's form asks for them) and sends `ph`/`ln` hashes to CAPI. Additive only; the copies in `chad/` and `mayumi/` were not changed. If your deployed functions have newer code (e.g. Turnstile), merge these fields into that.
- Mosongo's success message links to `/hidden-profit-scorecard.pdf`. Add his PDF (Desk ticket #1184137 attachment) to `mosongo/public/` before going live.
- Andie's app is SPA-routed (`/privacy-policy`, `/terms-of-use`); Pages serves `index.html` for those automatically.
