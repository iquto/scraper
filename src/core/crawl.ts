import { setTimeout as sleep } from 'node:timers/promises';
import { Configuration, createPlaywrightRouter, NonRetryableError, PlaywrightCrawler } from '@crawlee/playwright';
import { z } from 'zod';
import type { Context, Item, Scraper } from './scraper.ts';
import { select } from './select.ts';

export interface CrawlOptions {
    /** 1-based selection of the scraper's entry points, e.g. `1-5,8`; all of them when omitted. */
    only?: string;
    /** Stop after this many requests. */
    maxRequests?: number;
    /** Continue the previous run's request queue and dataset instead of starting clean. */
    resume?: boolean;
    /** Show the browser window, for debugging selectors. */
    headed?: boolean;
    /** Output file, `.json` or `.csv`. */
    out?: string;
}

/** Static assets a scraper never needs, matched as URL substrings (`.woff` covers `.woff2`). */
const BLOCKED = ['.webp', '.avif', '.ico', '.ttf', '.otf', '.mp4', '.webm', '.mp3'];

/** Runs a scraper to completion and exports its items. */
export async function crawl<T extends Item>(scraper: Scraper<T>, options: CrawlOptions = {}) {
    const { name, block = [] } = scraper;
    const out = options.out ?? `output/${name}.json`;
    const items = z.array(scraper.item);
    // Resolved before the browser launches, so an invalid selection fails fast.
    const start = (options.only ? select(scraper.start, options.only) : scraper.start).map(({ name: _, ...request }) => request);

    const router = createPlaywrightRouter<Context<T>>();
    for (const [label, handler] of Object.entries(scraper.routes)) router.addHandler(label, handler);

    const crawler = new PlaywrightCrawler<Pick<Context<T>, 'emit'>>({
        // A storage directory per scraper keeps runs isolated and makes each one resumable.
        configuration: new Configuration({
            storageDir: `storage/${name}`,
            purgeOnStart: !options.resume,
            headless: !options.headed,
        }),
        maxRequestsPerCrawl: options.maxRequests,
        respectRobotsTxtFile: true,
        maxConcurrency: 8,
        ...scraper.tuning,
        launchContext: { launchOptions: { args: ['--blink-settings=imagesEnabled=false'] } },
        preNavigationHooks: [
            async ({ blockRequests, gotoOptions }) => {
                if (scraper.requestDelaySecs) {
                    const { min, max } = scraper.requestDelaySecs;
                    await sleep((min + Math.random() * (max - min)) * 1000);
                }
                // Blocked at the network layer over CDP, which keeps the HTTP cache usable unlike `page.route`.
                await blockRequests({ extraUrlPatterns: [...BLOCKED, ...block] });
                // Handlers wait for the elements they need, so do not wait for the full page load.
                gotoOptions.waitUntil = 'domcontentloaded';
            },
        ],
        extendContext: ({ pushData, request }) => ({
            async emit(data) {
                const parsed = items.safeParse([data].flat());
                // Retrying cannot repair a selector that drifted from the schema.
                if (!parsed.success) {
                    throw new NonRetryableError(`Invalid ${name} item at ${request.url}\n${z.prettifyError(parsed.error)}`);
                }
                await pushData(parsed.data);
            },
        }),
        requestHandler: router,
    });

    const stats = await crawler.run(start);
    const exported = await crawler.exportData(out);
    return { stats, items: exported.length, out };
}
