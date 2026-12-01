# xero-dl

Download service for `dl.xerolinux.xyz`. XeroLinux ISOs are free; the site's Download page reads `/stats` and its buttons link to `/dl/<edition>`.

## Endpoints

| Route | What it does |
| --- | --- |
| `GET /stats` | Per-edition file, version, size, date, checksums, release and total counts. |
| `GET` / `HEAD /dl/<edition>?dl=<file>` | Checks the file against the catalog and streams it from the R2 binding, with `Range` support for resuming. A download counts, and uses 1 of the visitor's 5 downloads of that ISO per 3-hour window (the window starts at their first finished download of it), only when the file's last byte is sent; cancelled or failed transfers never count. A visitor can run 4 downloads at once. |
| `GET /quota` | For the site: `{ busy, editions: { <id>: { left, reset } } }`: whether 4 downloads are running, and per ISO the downloads left in the current window and its reset time (Unix seconds, 0 when no window is open). |
| `POST /staff/link` | `{ "key": "<STAFF_KEY>" }` from the site's hidden `staff` terminal command; returns the staff link token. Wrong keys are rate limited (10 per 15 minutes per visitor). |
| `GET` / `HEAD /s/<token>/<edition>` | Staff link: works in any browser, always serves the edition's current release, never counted or limited. Changing `STAFF_KEY` revokes every link. |
| `POST /admin/register` | Same JSON input and validation as `register-iso.py` (`query` / `register`). Needs `Authorization: Bearer <ADMIN_TOKEN>`. |
| `POST /admin/import` | One-time import of the VPS data, `{ "catalog": <catalog.json>, "counts": { "std": <downloads.json>, "nvidia": <downloads.json> } }`. It refuses once any data exists. |

Visitors are keyed by HMAC-SHA256 of their IP: IPv4 as is, IPv6 by its /64. Raw IPs are never stored.

## Local

```sh
npm install
npm test
cp .dev.vars.example .dev.vars   # fill in throwaway values
npx wrangler d1 migrations apply xero-dl --local
npm run dev
```

## Go-live (in this order)

1. **Create the database:** `npx wrangler d1 create xero-dl`, then put the printed id in `wrangler.toml`.
2. **Create the tables:** `npx wrangler d1 migrations apply xero-dl --remote`
3. **Bind the bucket:** `[[r2_buckets]]` in `wrangler.toml` binds `xeroiso` as `ISO`; no R2 keys are needed.
4. **Add the secrets:**
   ```sh
   npx wrangler secret put SALT
   npx wrangler secret put STAFF_KEY
   npx wrangler secret put ADMIN_TOKEN
   ```
5. **Deploy:** `npx wrangler deploy` creates the `dl.xerolinux.xyz` custom domain.
6. **Import the VPS data:** copy `r2lib/catalog.json` and `KDEPlasma/{std,nvidia}/downloads.json` from the VPS, then run:
   ```sh
   jq -n --slurpfile c catalog.json --slurpfile s std.json --slurpfile n nvidia.json \
     '{catalog: $c[0], counts: {std: $s[0], nvidia: $n[0]}}' > import.json
   curl -X POST https://dl.xerolinux.xyz/admin/import \
     -H "Authorization: Bearer $ADMIN_TOKEN" --data-binary @import.json
   ```
7. **Switch the uploader:** point XeroISO Uploader at `POST /admin/register` instead of `register-iso.py`.
8. **Test as staff:** run `staff` in the site terminal and download each edition.
9. **Retire the VPS:** once downloads and counts look right, it's no longer needed.
