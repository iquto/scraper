import type { PlaywrightCrawlerOptions, PlaywrightCrawlingContext } from '@crawlee/playwright';
import type { z } from 'zod';

/** A scraped record. */
export type Item = Record<string, unknown>;

/** Crawlee's Playwright context plus `emit`, the validated sink for scraped items. */
export type Context<T extends Item> = PlaywrightCrawlingContext & {
    /** Validates items against the scraper's schema and stores them. Invalid items fail the request. */
    emit(items: T | T[]): Promise<void>;
};

export type Handler<T extends Item> = (context: Context<T>) => Promise<void>;

/** Crawler knobs a scraper may tune for its target site. */
export type Tuning = Pick<
    PlaywrightCrawlerOptions,
    | 'maxConcurrency'
    | 'maxRequestsPerMinute'
    | 'maxRequestRetries'
    | 'sameDomainDelaySecs'
    | 'navigationTimeoutSecs'
    | 'requestHandlerTimeoutSecs'
>;

/** An entry point, routed to the handler of its label. */
export interface Start<Label extends string = string> {
    url: string;
    label: Label;
    /** Shown by `--list`, which numbers entry points for `--only`. */
    name?: string;
    /** Handed to the handler as `request.userData`. */
    userData?: Record<string, unknown>;
}

/** Everything site-specific about one scraping job. */
export interface Scraper<T extends Item = Item, Label extends string = string> {
    /** Identifier used on the CLI and for the storage and output paths. */
    name: string;
    /** Entry points; `--only` selects a subset of them by their 1-based position. */
    start: Start<NoInfer<Label>>[];
    /** Shape of one scraped item; every emitted item is validated against it. */
    item: z.ZodType<T>;
    /** One handler per request label. */
    routes: Record<Label, Handler<T>>;
    /** Extra URL substrings to block on top of the default static assets, e.g. analytics hosts. */
    block?: string[];
    /** Random delay before every page request, including retries. */
    requestDelaySecs?: { min: number; max: number };
    tuning?: Tuning;
}

/** Identity helper that infers the item type and the route labels of a scraper. */
export const defineScraper = <T extends Item, Label extends string>(scraper: Scraper<T, Label>) => scraper;
