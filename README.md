# scraper

A lean base for scraping JavaScript-rendered sites with TypeScript, [Crawlee](https://crawlee.dev) 4 and Playwright.

## Usage

```sh
npm install                                 # also downloads the Chromium headless shell
npm run scrape -- quotes                    # → output/quotes.json
npm run scrape -- quotes --out output/quotes.csv
npm run scrape -- quotes --max-requests 3   # cap the crawl while developing
npm run scrape -- quotes --resume           # continue an interrupted run
npm run scrape -- quotes --headed           # watch the browser; needs `npx playwright install chromium`
npm run scrape -- piccoma                   # all manga genres, top 50 each → output/piccoma.json
npm run scrape -- piccoma --list            # number the genres: 1 総合, 2 ファンタジー, … 13 BL
npm run scrape -- piccoma --only 1-3,6,13   # only those genres
```

`--list` numbers a scraper's entry points and `--only` picks them by number, as single numbers and inclusive ranges separated by commas. An invalid selection fails before the browser starts.

The Piccoma scraper crawls the genres of the ranking page's genre menu, numbered in menu order, and fails a page whose active genre differs from the expected one. It requests pages one at a time and waits a random 8–12 seconds before every request, including retries. Each output item contains the genre, rank, title, author, and product URL.

The process exits non-zero when any request failed.

## Adding a scraper

A scraper is one file in `src/scrapers/` registered in `src/scrapers/index.ts`. See [`quotes.ts`](src/scrapers/quotes.ts).

```ts
export const products = defineScraper({
    name: 'products',
    start: [{ url: 'https://example.com/catalog', label: 'LIST' }],
    item: z.object({ title: z.string().min(1), price: z.number() }),
    routes: {
        async LIST({ enqueueLinks }) {
            await enqueueLinks({ selector: 'a.product', label: 'DETAIL' });
        },
        async DETAIL({ page, emit }) {
            await page.locator('h1').waitFor({ state: 'attached' });
            await emit(await page.evaluate(() => ({ /* … */ })));
        },
    },
});
```

- Each handler receives Crawlee's Playwright context plus `emit`.
- `emit` validates items against `item`. An invalid item fails its request without retries, so selector drift surfaces as a failed run instead of bad data.
- `block` adds URL substrings to block. `tuning` overrides concurrency, rate limits, retries and timeouts for the site.

## What keeps it fast

- Images, stylesheets, fonts and media are blocked at the network layer over CDP, so the HTTP cache keeps working across pages.
- Navigation resolves at `domcontentloaded`; handlers wait only for the elements they read.
- Extraction runs as a single in-browser evaluation per page instead of one round trip per field.
- Only the Chromium headless shell is installed, and Crawlee autoscales concurrency to the machine up to `maxConcurrency`.

## Layout

| Path | Role |
| --- | --- |
| `src/core/scraper.ts` | The `Scraper` contract and `defineScraper` |
| `src/core/crawl.ts` | Runs a scraper: crawler setup, validation, export |
| `src/scrapers/` | One file per site, plus the registry |
| `src/main.ts` | CLI |
| `storage/<name>/` | Crawlee request queue and dataset for one scraper, reused by `--resume` |
| `output/` | Exported results |

`robots.txt` is respected. Only scrape sites whose terms allow it.
