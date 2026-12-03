import { parseArgs } from 'node:util';
import { crawl } from './core/crawl.ts';
import { scrapers } from './scrapers/index.ts';

const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        'max-requests': { type: 'string' },
        resume: { type: 'boolean' },
        headed: { type: 'boolean' },
        out: { type: 'string' },
    },
});

const scraper = scrapers[positionals[0] ?? ''];
if (!scraper) {
    console.error(`Usage: npm run scrape -- <scraper> [--max-requests <n>] [--resume] [--headed] [--out <file.json|csv>]`);
    console.error(`Scrapers: ${Object.keys(scrapers).join(', ')}`);
    process.exit(2);
}

const { stats, items, out } = await crawl(scraper, {
    maxRequests: values['max-requests'] ? Number(values['max-requests']) : undefined,
    resume: values.resume,
    headed: values.headed,
    out: values.out,
});

console.log(`${scraper.name}: ${items} items → ${out} (${stats.requestsSucceeded} pages ok, ${stats.requestsFailed} failed)`);
if (stats.requestsFailed > 0) process.exitCode = 1;
