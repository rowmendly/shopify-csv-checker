# Shopify product CSV checker

Checks a Shopify product CSV for problems before you import it. It runs in the browser: no upload, no account, no dependencies.

**Use it online:** https://rowmendly.pages.dev/shopify-csv-checker

## What it finds

- Column names with the wrong case, unknown columns, and two columns that mean the same thing
- Older column names that Shopify still accepts
- `Status` values other than `active`, `draft` or `archived`
- Prices that are not plain numbers, such as `14,00`
- Products without a title on their first row
- Repeated variants (same handle and options) and repeated SKUs
- Image addresses that are not http or https links

## What it cannot see

It does not connect to a store, so it knows nothing about your existing handles, collections, locations or plan limits. A clean report does not guarantee that an import succeeds. Back up your products and preview a small batch first.

## Run it locally

Download the files and open `index.html`. Files must be UTF-8, up to 4 MB, 10,000 records and 100 columns.

Run the tests with Node.js:

```
node test.mjs
```

## Files

| File | Purpose |
|---|---|
| `core.js` | CSV parsing and export |
| `shopify.js` | The checks. `shopify({h, data})` returns a list of findings |
| `validate.js` | The page |

Column names follow [Shopify's CSV reference](https://help.shopify.com/en/manual/products/import-export/using-csv) as read in December 2026. If Shopify changes a column, please open an issue.

MIT license. Independent project, unaffiliated with Shopify.
