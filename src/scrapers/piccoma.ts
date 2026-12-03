import { NonRetryableError } from '@crawlee/playwright';
import { z } from 'zod';
import { defineScraper } from '../core/scraper.ts';

const TOP_COUNT = 50;

/** Ranking genre IDs and names in the order of the site's genre menu, which `--list` and `--only` number from 1. */
const GENRES = [
    [0, '総合'],
    [2, 'ファンタジー'],
    [1, '恋愛'],
    [5, 'アクション'],
    [3, 'ドラマ'],
    [7, 'ホラー・ミステリー'],
    [9, '裏社会・アングラ'],
    [6, 'スポーツ'],
    [10, 'グルメ'],
    [4, '日常'],
    [16, '雑誌'],
    [13, 'TL'],
    [14, 'BL'],
] as const;

/** Piccoma's daily popularity ranking for the selected manga genres. */
export const piccoma = defineScraper({
    name: 'piccoma',
    start: GENRES.map(([id, genre]) => ({
        name: genre,
        url: `https://piccoma.com/web/ranking/K/P/${id}`,
        label: 'LIST' as const,
        userData: { genre },
    })),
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
        async LIST({ page, request, emit }) {
            const genre: string = request.userData.genre;
            const cards = page.locator('.PCM-productRanking .PCM-productTile > ul > li');
            await cards.first().waitFor({ state: 'attached' });

            const { active, items } = await page.evaluate((limit) => {
                const nodes = Array.from(
                    document.querySelectorAll('.PCM-productRanking .PCM-productTile > ul > li'),
                ).slice(0, limit);
                return {
                    active: document.querySelector('#js_genreMenuList .PCM-stt_active a')?.textContent?.trim(),
                    items: nodes.map((node) => ({
                        rank: Number(node.querySelector('.PCM-rankingProduct_rankNum')?.textContent?.trim()),
                        title: node.querySelector('.PCM-rankingProduct_title')?.textContent?.trim() ?? '',
                        author: node.querySelector('.PCM-rankingProduct_author')?.textContent?.trim() ?? '',
                        url: node.querySelector<HTMLAnchorElement>('a[href^="/web/product/"]')?.href ?? '',
                    })),
                };
            }, TOP_COUNT);

            // A renumbered genre ID would otherwise label one genre's ranking with another's name.
            if (active !== genre) {
                throw new NonRetryableError(`Expected genre ${genre} at ${request.loadedUrl}, found ${active ?? 'none'}`);
            }
            if (items.length !== TOP_COUNT || items.some((item, index) => item.rank !== index + 1)) {
                throw new NonRetryableError(`Expected ranks 1-${TOP_COUNT} at ${request.loadedUrl}, got ${items.length} items`);
            }
            await emit(items.map((item) => ({ ...item, genre })));
        },
    },
});
