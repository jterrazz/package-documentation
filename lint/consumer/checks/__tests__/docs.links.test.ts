import { describe, expect, test, vi } from 'vitest';

import { readPage } from '../../../kit/project/page.js';
import { anchorsIn, citedPaths, isTestFile, ownAddresses, unreadLinks } from '../docs.links.js';
import type { Ground } from '../docs.links.js';
import { fixesOf, foundBy } from './docs.page.fixtures.js';

const FILES = new Set([
    'README.md',
    'docs',
    'docs/x.md',
    'lint/deep',
    'docs/README.md',
    'docs/a.png',
    'lint/a.ts',
]);

const MAP = readPage('docs/README.md', '# Map\n\n## The parts\n');

const GROUND: Ground = {
    exists: (path) => FILES.has(path),
    isIgnored: (path) => path === 'lint/built.ts' || path === 'docs/built.png',
    anchors: anchorsIn([MAP]),
};

describe('docs.links', () => {
    test('ownAddresses: repeated targets build one index and only errors need coordinates', async () => {
        // Given - two links to one heading, a line link and a missing heading
        const page = await import('../../../kit/project/page.js');
        using indexed = vi.spyOn(page, 'anchorsOfPage');
        using positioned = vi.spyOn(page, 'positionAt');
        const base = 'https://github.com/acme/a.b/blob/main/docs/README.md#';
        const text = ['the-parts', 'the-parts', 'L5', 'absent']
            .map((anchor) => base + anchor)
            .join('\n');

        // When - the addresses are checked in one pass
        const findings = ownAddresses('acme/a.b', { ...GROUND, anchors: anchorsIn([MAP]) })(text);

        // Then - repeated addresses cost a lookup and the missing heading keeps its exact place
        expect(findings.map(({ column, line }) => [column, line])).toStrictEqual([[1, 4]]);
        expect(indexed).toHaveBeenCalledOnce();
        expect(positioned).toHaveBeenCalledOnce();
    });

    test('anchorsIn: a later pass sees a changed HTML id at the same path', () => {
        // Given - the same page before and after an id changes
        const indexed = (id: string) => anchorsIn([readPage(MAP.path, `<a id="${id}"></a>`)]);
        const before = indexed('first');
        const after = indexed('next');

        // Then - each reading keeps its own names
        expect(before(MAP.path)).toStrictEqual(new Set(['first']));
        expect(after(MAP.path)).toStrictEqual(new Set(['next']));
        expect(after('other.md')).toBeNull();
    });

    test('unreadLinks: HTML links and pictures reach a file, and an anchor its heading', () => {
        // Given - tags that resolve, tags that do not, and a link by reference
        const page = [
            '<a href="README.md#the-parts">ok</a> <img src="a.png"> <img src="/docs/a.png">',
            '<a href="gone.md">x</a> <img src="b.png" srcset="c.png 2x">',
            '<a href="README.md#lost">x</a> <a href="../../out.md">x</a> <a href="https://a.example/#b">x</a>',
            '<img src="built.png"> [x](gone.md)',
            '',
            '[map]: README.md#absent',
        ];

        // Then - each dead end once
        expect(foundBy(unreadLinks(GROUND), page, 'docs/x.md')).toStrictEqual([
            '2 html-link-resolves: gone.md names no file of this repository',
            '2 html-link-resolves: b.png names no file of this repository',
            '2 html-link-resolves: c.png names no file of this repository',
            '3 link-anchor-resolves: #lost names no heading of docs/README.md',
            '6 link-anchor-resolves: #absent names no heading of docs/README.md',
        ]);
    });

    test('citedPaths: a path in backticks is on disk, beside the page or ignored, but in a record', () => {
        // Given - paths that hold, one that does not, and two that are not this rule's
        const page = '`lint/a.ts` `lint/built.ts` `lint/gone.ts` `src/x.ts` `a/b`';

        // Then - the one that names nothing
        expect([
            foundBy(citedPaths(GROUND), page),
            foundBy(citedPaths(GROUND), page, 'docs/decisions/001-a.md'),
        ]).toStrictEqual([['1 path-resolves: `lint/gone.ts` names nothing on disk'], []]);
    });

    test('ownAddresses tolerates literal percent signs and reads escaped fragments in full', () => {
        // Given - a literal percent in a tracked file name, an escaped heading and a later missing file
        const check = ownAddresses('acme/a.b', {
            ...GROUND,
            exists: (path) => FILES.has(path) || path === 'docs/100%.md',
            anchors: anchorsIn([readPage('docs/100%.md', '# Café')]),
        });
        const base = 'https://github.com/acme/a.b/blob/main/docs/';
        const links = ['100%.md#caf%C3%A9', '100%25.md#caf%C3%A8', 'missing.md'];

        // Then - only the wrong heading and the missing file fail
        expect(
            check(links.map((link) => `${base}${link}`).join('\n')).map(({ line, found }) => [
                line,
                found,
            ]),
        ).toStrictEqual([
            [2, '#cafè names no heading of docs/100%.md'],
            [3, 'the address names docs/missing.md, which this repository does not hold'],
        ]);
    });

    test('unreadLinks keeps independent file and heading errors at the same target', () => {
        // Given - the indexed page is known while its file no longer exists
        const check = unreadLinks({ ...GROUND, exists: () => false });

        expect(fixesOf(check, '<a href="/docs/README.md#absent">x</a>')).toStrictEqual([
            'correct the path, or remove the tag',
            'copy the anchor from the heading it names, or link the page alone',
        ]);
        // Then - the reference only checks the heading, while HTML checks both
        expect(
            foundBy(check, [
                '<a href="/docs/README.md#absent">x</a>',
                '',
                '[ref]: /docs/README.md#absent',
            ]),
        ).toStrictEqual([
            '1 html-link-resolves: /docs/README.md#absent names no file of this repository',
            '1 link-anchor-resolves: #absent names no heading of docs/README.md',
            '3 link-anchor-resolves: #absent names no heading of docs/README.md',
        ]);
    });

    test('ownAddresses: an address of this repository names a file and a heading of today', () => {
        // Given - addresses of this repository, of another one, of a tag, and one a program builds
        const own = 'https://github.com/acme/a.b';
        const text = [
            `${own}/blob/main/docs/README.md#the-parts and ${own}/tree/main/docs/ and ${own}/tree/main.`,
            `${own}/blob/main/docs/gone.md.`,
            `${own}/blob/main/docs/README.md#lost ${own}/blob/main/lint/a.ts#L3-L9`,
            `https://github.com/acme/other/blob/main/x ${own}/blob/v1/x`,
            `${own}/blob/main/docs/\${page}.md`,
        ].join('\n');

        // Then - the two that lead nowhere
        expect(
            ownAddresses(
                'acme/a.b',
                GROUND,
            )(text).map(({ found, line, name }) => [line, name, found]),
        ).toStrictEqual([
            [
                2,
                'own-address-resolves',
                'the address names docs/gone.md, which this repository does not hold',
            ],
            [3, 'own-address-resolves', '#lost names no heading of docs/README.md'],
        ]);
    });

    test('isTestFile: a test invents the addresses it holds', () => {
        // Given - a test in each place one sits, and a source
        const files = ['specs/a.spec.ts', 'src/__tests__/a.test.ts', 'src/specs.ts'];

        // Then - only the source is read
        expect(files.map((path) => isTestFile(path))).toStrictEqual([true, true, false]);
    });

    test('unreadLinks: reads an anchor of the page itself, a link from the root, and no file outside', () => {
        // Given - the map linking its own headings, itself from the root, a line of a file and a sibling
        const page = [
            '<a href="#the-parts">x</a> <a href="#own">x</a> <a href="/docs/README.md#own">x</a>',
            '<a href="README.md">x</a> <a href="/lint/a.ts#L3">x</a> <a href="../../out.md#own">x</a>',
            '[x](#own)',
        ];

        // Then - the two anchors nobody wrote; rumdl reads the last line
        expect(foundBy(unreadLinks(GROUND), page, 'docs/README.md')).toStrictEqual([
            '1 link-anchor-resolves: #own names no heading of docs/README.md',
            '1 link-anchor-resolves: #own names no heading of docs/README.md',
        ]);
    });

    test('ownAddresses: leaves the lines of a page, the end of a sentence and what a program builds', () => {
        // Given - four addresses that hold, or that nobody can judge
        const own = 'https://github.com/acme/a.b';
        const text = [
            `${own}/blob/main/docs/README.md#L3 ${own}/blob/main/docs/README.md...`,
            `${own}/blob/main/docs/gone-<page>.md ${own}/tree/main/#lost`,
        ].join('\n');

        // Then - nothing
        expect(ownAddresses('acme/a.b', GROUND)(text)).toStrictEqual([]);
    });

    test('unreadLinks and citedPaths: read a folder with its last bar or without', () => {
        // Given - two folders that exist
        // Then - nothing to say
        expect([
            foundBy(unreadLinks(GROUND), '<a href="/docs/">x</a>'),
            foundBy(citedPaths(GROUND), '`lint/deep/`'),
        ]).toStrictEqual([[], []]);
    });

    test('citedPaths and ownAddresses: say how to repair', () => {
        // Given - a path, a file and a heading that are gone
        const own = 'https://github.com/acme/a.b/blob/main/docs';
        const fixes = [
            ...fixesOf(citedPaths(GROUND), '`lint/gone.ts`'),
            ...ownAddresses(
                'acme/a.b',
                GROUND,
            )(`${own}/gone.md ${own}/README.md#lost`).map(({ fix }) => fix),
        ];

        // Then - one sentence each
        expect(fixes).toStrictEqual([
            "write the path as it is today; a path of the reader's own project goes in a fence",
            'correct the address, or link the page by its relative path',
            'copy the anchor from the heading it names, or drop it',
        ]);
    });
});
