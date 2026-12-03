import { NonRetryableError } from '@crawlee/playwright';
import { z } from 'zod';
import { defineScraper } from '../core/scraper.ts';

const START_URL = 'https://piccoma.com/web/ranking/K/P/0';
const TOP_COUNT = 50;

/** Piccoma's daily popularity ranking for every manga genre. */
export const piccoma = defineScraper({
    name: 'piccoma',
    start: [{ url: START_URL, label: 'LIST' }],
    item: z.object({
        genre: z.string().min(1),
        rank: z.number().int().min(1).max(TOP_COUNT),
        title: z.string().min(1),
        author: z.string(),
        url: z.url(),
    }),
    requestDelaySecs: { min: 8, max: 12 },
    tuning: {
        maxConcurrency: 1,
        navigationTimeoutSecs: 60,
        requestHandlerTimeoutSecs: 60,
    },
    routes: {
        async LIST({ page, request, emit, enqueueLinks }) {
            const cards = page.locator('.PCM-productRanking .PCM-productTile > ul > li');
            await cards.first().waitFor({ state: 'attached' });

            const { genre, items } = await page.evaluate((limit) => {
                const nodes = Array.from(
                    document.querySelectorAll('.PCM-productRanking .PCM-productTile > ul > li'),
                ).slice(0, limit);
                return {
                    genre: document.querySelector('#js_genreMenuList .PCM-stt_active a')?.textContent?.trim() ?? '',
                    items: nodes.map((node) => ({
                        rank: Number(node.querySelector('.PCM-rankingProduct_rankNum')?.textContent?.trim()),
                        title: node.querySelector('.PCM-rankingProduct_title')?.textContent?.trim() ?? '',
                        author: node.querySelector('.PCM-rankingProduct_author')?.textContent?.trim() ?? '',
                        url: node.querySelector<HTMLAnchorElement>('a[href^="/web/product/"]')?.href ?? '',
                    })),
                };
            }, TOP_COUNT);

            if (items.length !== TOP_COUNT || items.some((item, index) => item.rank !== index + 1)) {
                throw new NonRetryableError(`Expected ranks 1-${TOP_COUNT} at ${request.loadedUrl}, got ${items.length} items`);
            }
            await emit(items.map((item) => ({ ...item, genre })));

            if (request.url === START_URL) {
                await enqueueLinks({ selector: '#js_genreMenuList a[href^="/web/ranking/K/P/"]', label: 'LIST' });
            }
        },
    },
});
