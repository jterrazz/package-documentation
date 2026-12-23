import type { Judged } from '../../../kit/checker/judged.js';
import { readPage } from '../../../kit/project/page.js';
import type { Page } from '../../../kit/project/page.js';

export const GUIDE = 'docs/guides/a.md';

/** How one rule says to repair a page. */
export const fixesOf = (
    rule: (page: Page) => readonly Judged[],
    text: string,
    path = GUIDE,
): string[] => rule(readPage(path, text)).map(({ fix }) => fix);

/** What one rule finds in a page, each finding as `line name: found`. */
export const foundBy = (
    rule: (page: Page) => readonly Judged[],
    lines: readonly string[] | string,
    path = GUIDE,
): string[] =>
    rule(readPage(path, typeof lines === 'string' ? lines : lines.join('\n'))).map(
        ({ found, line, name }) => `${String(line)} ${name}: ${found}`,
    );
