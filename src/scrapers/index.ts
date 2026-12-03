import type { Scraper } from '../core/scraper.ts';
import { quotes } from './quotes.ts';

/** Every runnable scraper, keyed by its CLI name. */
export const scrapers: Record<string, Scraper> = { quotes };
