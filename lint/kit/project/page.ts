import { headingsOf } from './headings.js';
import type { Heading } from './headings.js';
import { htmlAnchors, linksOf, localTarget } from './links.js';
import type { Link } from './links.js';
import { masked } from './masked.js';
import type { Masked } from './masked.js';

/** One Markdown page, read once for every rule. */
export type Page = Masked & {
    headings: Heading[];
    links: Link[];
    path: string;
    text: string;
};

export function readPage(path: string, text: string): Page {
    const parts = masked(text);

    return {
        ...parts,
        headings: headingsOf(parts),
        links: linksOf(parts.prose, parts.cited),
        path,
        text,
    };
}

export const linkedFrom = (path: string, text: string): string[] =>
    readPage(path, text)
        .links.map(({ target }) => localTarget(target))
        .filter((local) => local !== null)
        .map((local) => local.path.replace(/^\.\//u, ''));

/** Every name a link may put after `#` on this page: its headings, as GitHub writes them, and the ids of its HTML. */
export function anchorsOfPage(page: Pick<Page, 'headings' | 'prose' | 'text'>): Set<string> {
    // invariant: generated sections still contribute link destinations and number later headings.
    const all = page.text.includes('<!-- GENERATED:') ? masked(page.text, true) : null;
    const headings = all === null ? page.headings : headingsOf(all);
    const ids = htmlAnchors((all ?? page).prose);

    return new Set([...headings.map(({ slug }) => slug), ...ids]);
}

export type Position = { column: number; line: number };

/** The line and the column, from 1, of an offset in a text. */
export function positionAt(text: string, offset: number): Position {
    const before = text.slice(0, offset);
    const start = before.lastIndexOf('\n') + 1;

    return { column: offset - start + 1, line: before.split('\n').length };
}

const RECORD = /(?:^|\/)decisions\/\d{3}-[^/]+\.md$/u;

/** A numbered decision record: a page frozen on the day it was written. */
export const isDecisionRecord = (path: string): boolean => RECORD.test(path);

/** A page written for a reader: the manual's, and every README. An agent's brief or skill, a wiki and a frozen record are not. */
export const isReaderPage = (path: string): boolean =>
    /(?:^|\/)README\.md$/u.test(path) ||
    (path.startsWith('docs/') && !isDecisionRecord(path) && !path.endsWith('/_template.md'));

/** A page a reader goes through from its first line to its last, where a reference is looked up. */
export const isReadThrough = (path: string): boolean =>
    /^docs\/(?:start|guides|concepts)\/[^/]+\.md$/u.test(path);
