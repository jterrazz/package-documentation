import type { Seen } from './browser.js';

/** One page and what each screen showed of it. */
export type Shown = { page: string; screens: { name: string; seen: Seen }[] };

/** The lines that say what a reader would not see of a page, none for a page that shows whole. */
export function reportOf({ page, screens }: Shown): string[] {
    const broken = new Set(screens.flatMap(({ seen }) => seen.broken));
    const remote = new Set(screens.flatMap(({ seen }) => seen.remote));
    const phone = screens.find(({ name }) => name === 'phone')?.seen.wide ?? [];

    return [
        ...[...broken].map((picture) => `broken  ${page}  ${picture}`),
        ...screens
            .filter(({ seen }) => seen.overflow > 0)
            .map(
                ({ name, seen }) =>
                    `spills  ${page}  ${String(seen.overflow)} px wider than the ${name}`,
            ),
        ...phone.map(
            ({ hidden, kind, opening }) =>
                `cut     ${page}  ${String(hidden)} px of a ${kind}: ${opening}`,
        ),
        ...[...remote].map((picture) => `remote  ${page}  ${picture}`),
    ];
}

/** Whether a line says the page itself is wrong, where a cut block still scrolls and a remote picture may be fine. */
export const isFailure = (line: string): boolean => /^(?:broken|spills) /u.test(line);
