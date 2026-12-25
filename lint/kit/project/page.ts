import { headingsOf } from './headings.js';
import type { Heading } from './headings.js';
import { linksOf, localTarget } from './links.js';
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

const ANCHOR = /\b(?:id|name)\s*=\s*(?:"(?<double>[^"]+)"|'(?<single>[^']+)')/giu;

const TAG = /<[a-z][^>]*>/giu;

export function readPage(path: string, text: string): Page {
    const parts = masked(text);

    return {
        ...parts,
        headings: headingsOf(parts.cited),
        links: linksOf(parts.prose, parts.cited),
        path,
        text,
    };
}

/** Every path of this repository a page links, as it is written from the page. */
export const localPathsOf = ({ links }: Pick<Page, 'links'>): string[] =>
    links
        .map(({ target }) => localTarget(target))
        .filter((local) => local !== null)
        .map(({ path }) => path.replace(/^\.\//u, ''));

/** Every name a link may put after `#` on this page: its headings, as GitHub writes them, and the ids of its HTML. */
export function anchorsOfPage(page: Pick<Page, 'headings' | 'prose'>): Set<string> {
    const ids = [...page.prose.matchAll(TAG)].flatMap(([tag]) =>
        [...tag.matchAll(ANCHOR)].map(({ groups }) => groups?.double ?? groups?.single ?? ''),
    );

    return new Set([...page.headings.map(({ slug }) => slug), ...ids]);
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

/** What the maintainer expects of the repository, at its root. */
export const CONSTITUTION = 'CONSTITUTION.md';

/** A page written for a reader: the manual's, every README and the constitution. An agent's brief or skill, a wiki and a frozen record are not. */
export const isReaderPage = (path: string): boolean =>
    path === CONSTITUTION ||
    /(?:^|\/)README\.md$/u.test(path) ||
    (path.startsWith('docs/') && !isDecisionRecord(path) && !path.endsWith('/_template.md'));

/** A page a reader goes through from its first line to its last, where a reference is looked up. */
export const isReadThrough = (path: string): boolean =>
    /^docs\/(?:start|guides|concepts)\/[^/]+\.md$/u.test(path);
