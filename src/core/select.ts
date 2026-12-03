/** Invalid command-line input, reported with the usage text instead of a stack trace. */
export class UsageError extends Error {}

/**
 * Picks list entries by a 1-based selection of numbers and inclusive ranges, e.g. `1-5,8,13`.
 * Returns them in list order without duplicates.
 */
export function select<T>(list: readonly T[], spec: string): T[] {
    const picked = new Set<number>();
    for (const part of spec.split(',')) {
        const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
        const from = Number(match?.[1]);
        const to = Number(match?.[2] ?? from);
        if (!match || from < 1 || from > to || to > list.length) {
            throw new UsageError(`Invalid selection "${part.trim()}": use numbers and ranges within 1-${list.length}, e.g. 1-3,6`);
        }
        for (let n = from; n <= to; n++) picked.add(n - 1);
    }
    return list.filter((_, index) => picked.has(index));
}
