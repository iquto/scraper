import { parseArgs } from 'node:util';
import { crawl } from './core/crawl.ts';
import { UsageError } from './core/select.ts';
import { scrapers } from './scrapers/index.ts';

const USAGE = `Usage: npm run scrape -- <scraper> [--list] [--only <1-5,8>] [--max-requests <n>] [--resume] [--headed] [--out <file.json|csv>]
Scrapers: ${Object.keys(scrapers).join(', ')}`;

function usage(message?: string): never {
    if (message) console.error(message);
    console.error(USAGE);
    process.exit(2);
}

const { values, positionals } = (() => {
    try {
        return parseArgs({
            allowPositionals: true,
            options: {
                list: { type: 'boolean' },
                only: { type: 'string' },
                'max-requests': { type: 'string' },
                resume: { type: 'boolean' },
                headed: { type: 'boolean' },
                out: { type: 'string' },
            },
        });
    } catch (error) {
        usage((error as Error).message);
    }
})();

const scraper = scrapers[positionals[0] ?? ''] ?? usage();

if (values.list) {
    scraper.start.forEach((start, index) => console.log(`${index + 1}\t${start.name ?? start.url}`));
    process.exit(0);
}

const { stats, items, out } = await crawl(scraper, {
    only: values.only,
    maxRequests: values['max-requests'] ? Number(values['max-requests']) : undefined,
    resume: values.resume,
    headed: values.headed,
    out: values.out,
}).catch((error: unknown) => (error instanceof UsageError ? usage(error.message) : Promise.reject(error)));

console.log(`${scraper.name}: ${items} items → ${out} (${stats.requestsSucceeded} pages ok, ${stats.requestsFailed} failed)`);
if (stats.requestsFailed > 0) process.exitCode = 1;
