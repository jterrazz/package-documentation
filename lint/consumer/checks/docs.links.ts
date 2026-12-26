import { posix } from 'node:path';

import type { Judged } from '../../kit/checker/judged.js';
import { localTarget } from '../../kit/project/links.js';
import type { Link } from '../../kit/project/links.js';
import { anchorsOfPage, isDecisionRecord, positionAt } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';

/** What a link is judged against: the disk, what git ignores, and the pages already read. */
export type Ground = {
    exists: (path: string) => boolean;
    /** Whether git ignores a path: a clone or a build another machine does not hold proves nothing. */
    isIgnored: (path: string) => boolean;
    anchors: (path: string) => null | ReadonlySet<string>;
};

/** Build a target's anchor set on its first link and keep it for this reading of the manual. */
export function anchorsIn(pages: readonly Page[]): Ground['anchors'] {
    const byPath = new Map(pages.map((page) => [page.path, page]));
    const index = new Map<string, ReadonlySet<string>>();

    return (path) => {
        const page = byPath.get(path);
        if (page === undefined) {
            return null;
        }
        let names = index.get(path);
        if (names === undefined) {
            names = anchorsOfPage(page);
            index.set(path, names);
        }

        return names;
    };
}

const OUTSIDE = /^\.\.(?:\/|$)/u;

const LINE_ANCHOR = /^L\d+(?:C\d+)?(?:-L?\d+(?:C\d+)?)?$/u;

/** Whether `anchor` names a place of the page at `path`; a file that is no page only knows its lines. */
export function holdsAnchor({ anchors }: Ground, path: string, anchor: string): boolean {
    if (anchor === '' || LINE_ANCHOR.test(anchor)) {
        return true;
    }
    const target = anchors(path);

    return target === null || target.has(anchor);
}

// outside: GitHub reads a link that opens on `/` from the root of the repository.
function pathFrom(from: string, target: string): string {
    if (target === '') {
        return from;
    }
    const folder = target.startsWith('/') ? '.' : posix.dirname(from);

    return posix.join(folder, target).replace(/\/$/u, '');
}

function anchorFinding(page: Page, link: Link, ground: Ground): Judged[] {
    const target = localTarget(link.target);
    if (target === null) {
        return [];
    }
    const path = pathFrom(page.path, target.path);
    if (OUTSIDE.test(path) || holdsAnchor(ground, path, target.anchor)) {
        return [];
    }

    return [
        {
            ...positionAt(page.prose, link.offset),
            fix: 'copy the anchor from the heading it names, or link the page alone',
            found: `#${target.anchor} names no heading of ${path}`,
            name: 'link-anchor-resolves',
        },
    ];
}

function targetFinding(page: Page, link: Link, ground: Ground): Judged[] {
    const target = localTarget(link.target);
    if (target === null) {
        return [];
    }
    const path = pathFrom(page.path, target.path);
    if (OUTSIDE.test(path) || ground.exists(path) || ground.isIgnored(path)) {
        return [];
    }

    return [
        {
            ...positionAt(page.prose, link.offset),
            fix: 'correct the path, or remove the tag',
            found: `${link.target} names no file of this repository`,
            name: 'html-link-resolves',
        },
    ];
}

/** The links rumdl does not read: HTML tags, and the anchors of links written by reference. */
export function unreadLinks(ground: Ground): (page: Page) => Judged[] {
    return (page) =>
        page.links.flatMap((link) => {
            if (link.form === 'html') {
                return [...targetFinding(page, link, ground), ...anchorFinding(page, link, ground)];
            }

            return link.form === 'reference' ? anchorFinding(page, link, ground) : [];
        });
}

// invariant: the opening folders are closed on purpose, or every `a/b` in a sentence would read as a path; `docs/` and `src/` are absent because a page teaching a convention names the reader's tree.
const CITED_PATH =
    /`(?<path>(?:apps|bin|lib|lint|packages|presets|specs|tests)\/[a-zA-Z\d._/-]+)`/gu;

/** Paths written in backticks that name nothing. */
export function citedPaths(ground: Ground): (page: Page) => Judged[] {
    return (page) =>
        isDecisionRecord(page.path)
            ? []
            : [...page.cited.matchAll(CITED_PATH)].flatMap(({ groups, index }) => {
                  const path = (groups?.path ?? '').replace(/\/$/u, '');
                  const isKnown =
                      ground.exists(path) ||
                      ground.exists(pathFrom(page.path, path)) ||
                      ground.isIgnored(path);

                  return isKnown
                      ? []
                      : [
                            {
                                ...positionAt(page.cited, index),
                                fix: "write the path as it is today; a path of the reader's own project goes in a fence",
                                found: `\`${path}\` names nothing on disk`,
                                name: 'path-resolves',
                            },
                        ];
              });
}

/** Whether a file is a test's: the addresses it holds are invented. */
export const isTestFile = (path: string): boolean =>
    /(?:^|\/)(?:specs|tests|__tests__)\//u.test(path);

/** Absolute GitHub addresses of this repository's main branch that lead nowhere, in any text. */
export function ownAddresses(repository: string, ground: Ground): (text: string) => Judged[] {
    const escaped = repository.replaceAll('.', String.raw`\.`);
    const address = new RegExp(
        `https://github\\.com/${escaped}/(?:blob|tree)/main(?<path>/[\\w./@%+-]*)?(?<query>\\?[\\w=&-]*)?(?:#(?<anchor>[\\p{L}\\p{N}_-]+))?(?<next>.?)`,
        'giu',
    );

    return (text) =>
        // Stryker disable next-line StringLiteral,ConditionalExpression: a shortcut past the texts that hold no address, which finds the same
        text.includes('github.com')
            ? [...text.matchAll(address)].flatMap(({ groups = {}, index }) => {
                  // invariant: an address cut by a placeholder (`.../docs/${page}`, `.../<page>.md`) is built by a program, which this reader cannot run.
                  if (/[$<{*[]/u.test(groups.next ?? '')) {
                      return [];
                  }
                  const path = decodeURIComponent(groups.path ?? '').replaceAll(/^\/|[/.]+$/gu, '');
                  if (path !== '' && !ground.exists(path)) {
                      return [
                          {
                              ...positionAt(text, index),
                              name: 'own-address-resolves',
                              fix: 'correct the address, or link the page by its relative path',
                              found: `the address names ${path}, which this repository does not hold`,
                          },
                      ];
                  }
                  const anchor = groups.anchor ?? '';

                  return holdsAnchor(ground, path, anchor)
                      ? []
                      : [
                            {
                                ...positionAt(text, index),
                                name: 'own-address-resolves',
                                fix: 'copy the anchor from the heading it names, or drop it',
                                found: `#${anchor} names no heading of ${path}`,
                            },
                        ];
              })
            : [];
}
