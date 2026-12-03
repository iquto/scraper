import { z } from 'zod';
import { defineScraper } from '../core/scraper.ts';

/** Quotes from the JavaScript-rendered variant of the quotes.toscrape.com scraping sandbox. */
export const quotes = defineScraper({
    name: 'quotes',
    start: [{ url: 'https://quotes.toscrape.com/js/', label: 'LIST' }],
    item: z.object({
        text: z.string().min(1),
        author: z.string().min(1),
        tags: z.array(z.string().min(1)),
        url: z.url(),
    }),
    routes: {
        async LIST({ page, request, emit, enqueueLinks }) {
            const cards = page.locator('.quote');
            await cards.first().waitFor({ state: 'attached' });

            // One round trip to the browser extracts the whole page.
            const found = await cards.evaluateAll((nodes) =>
                nodes.map((node) => ({
                    text: node.querySelector('.text')?.textContent?.replace(/^“|”$/g, '') ?? '',
                    author: node.querySelector('.author')?.textContent ?? '',
                    tags: Array.from(node.querySelectorAll('.tag'), (tag) => tag.textContent ?? ''),
                })),
            );
            await emit(found.map((quote) => ({ ...quote, url: request.loadedUrl })));

            await enqueueLinks({ selector: '.next > a', label: 'LIST' });
        },
    },
});
