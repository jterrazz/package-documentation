import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

import { readDocsTree } from '../../../kit/project/docs-tree.js';
import { auditDocs } from '../docs.js';
import { brokenIn, foundIn, manual } from './docs.manual.fixtures.js';

describe('docs', () => {
    test('auditDocs: says nothing of a manual that holds', () => {
        // Given - a map, the three pages every manual owes, a README and a brief
        // Then - nothing to repair
        expect(auditDocs(manual())).toStrictEqual([]);
    });

    test('auditDocs: says one thing of a repository with no manual, in four parts', () => {
        // Given - no `docs/`
        const violations = auditDocs(manual({ drop: ['docs/'] }));

        // Then - the absence, and none of its consequences
        expect(violations).toStrictEqual([
            {
                message:
                    'found: docs/ is missing · why: a repository without one is explained only by whoever wrote it · fix: copy the page templates of @jterrazz/documentation into docs/, starting with the map · read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#manual-present',
                path: 'docs/',
                rule: 'docs/manual-present',
            },
        ]);
    });

    test('auditDocs: holds the map to its pages, both ways', () => {
        // Given - no map, then a map with a row too many and a row too few
        const map =
            '[a](concepts/architecture.md) [b](guides/develop.md) [z](guides/gone.md) [r](../README.md)';

        // Then - each side of the disagreement is named, and a link to the README is welcome
        expect([
            brokenIn(manual({ pages: { 'docs/README.md': '' } })).length,
            foundIn(manual({ pages: { 'docs/README.md': map } })),
        ]).toStrictEqual([
            3,
            [
                'map-matches-pages: the map links guides/gone.md, which has no file',
                'map-matches-pages: the map does not link guides/test.md',
            ],
        ]);
    });

    test('auditDocs: asks for the map itself', () => {
        // Given - pages and no `docs/README.md`
        const tree = manual();
        const { 'docs/README.md': _, ...pages } = tree.pages;

        // Then - one finding, no row to compare
        expect(auditDocs({ ...tree, pages })).toStrictEqual([
            {
                message:
                    'found: docs/README.md is missing · why: it is the one page a visitor can guess the address of · fix: write docs/README.md: one line per page, under a heading per kind of reader · read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#map-present',
                path: 'docs/README.md',
                rule: 'docs/map-present',
            },
        ]);
    });

    test('auditDocs: keeps the folder to its sections, with nothing loose', () => {
        // Given - a folder of another kind and a page beside the map
        const tree = manual({
            add: [
                'docs/_assets/',
                'docs/_assets/a.webp',
                'docs/agents/',
                'docs/agents/a.md',
                'docs/x.md',
                'home/docs/x.md',
            ],
        });

        // Then - the folder is named once, not each page in it
        expect(brokenIn(tree)).toStrictEqual([
            'docs/no-unknown-subfolder docs/agents/',
            'docs/no-loose-file docs/x.md',
        ]);
    });

    test('auditDocs: asks the brief for its route, and one brief alone', () => {
        // Given - no brief, a brief that routes nowhere, and two briefs
        const trees = [
            manual({ brief: null }),
            manual({ brief: 'Run make.' }),
            manual({ secondBrief: true }),
        ];

        // Then - each says which
        expect(trees.flatMap((tree) => foundIn(tree))).toStrictEqual([
            'brief-routes-to-the-map: CLAUDE.md is missing',
            'brief-routes-to-the-map: CLAUDE.md does not name docs/README.md',
            'no-agents-brief: AGENTS.md is a second brief beside CLAUDE.md',
        ]);
    });

    test('auditDocs: recognises known root paths in a map, a guide and the README', () => {
        // Given - every part of the manual points to a file in this repository
        const { pages } = manual();
        const tree = manual({
            add: ['docs/_assets/', 'docs/_assets/blue logo.svg'],
            pages: {
                'README.md': (pages['README.md'] ?? '').replace(
                    'docs/README.md',
                    '/docs/README.md',
                ),
                'docs/README.md': (pages['docs/README.md'] ?? '').replace(
                    'guides/test.md',
                    '/docs/guides/test.md#part',
                ),
                'docs/guides/develop.md':
                    '<img src=/docs/_assets/blue%20logo.svg alt="A blue logo"> [Read](/README.md) [Map](/docs/)',
            },
        });

        // Then - none reaches across repositories and both navigation checks still hold
        expect(foundIn(tree)).toStrictEqual([]);
    });

    test('auditDocs: a root-relative path cannot climb out and back', () => {
        // Given - a missing root destination and an attempt to return after leaving the repository
        const tree = manual({
            pages: { 'docs/guides/develop.md': '[A](/../docs/README.md) [B](/docs/missing.md)' },
        });

        // Then - the manual has no evidence that either destination is safe
        expect(foundIn(tree)).toStrictEqual([
            'no-cross-repository-link: docs/guides/develop.md links /../docs/README.md, outside this repository',
            'no-cross-repository-link: docs/guides/develop.md links /docs/missing.md, outside this repository',
        ]);
    });

    test('auditDocs: a listed alias cannot restore a destination rejected on disk', ({
        onTestFinished,
    }) => {
        // Given - an alias inside the manual points outside the repository
        const root = mkdtempSync(join(tmpdir(), 'manual-'));
        onTestFinished(() => {
            rmSync(root, { recursive: true, force: true });
        });
        mkdirSync(join(root, 'docs'));
        symlinkSync(join(root, '..'), join(root, 'docs', 'alias'));
        writeFileSync(join(root, 'docs', 'README.md'), '[outside](/docs/alias)');
        const tree = readDocsTree(root, { content: false, publishable: false });
        // Then - even an empty set of confirmed destinations is authoritative
        expect(foundIn(tree)).toContain(
            'no-cross-repository-link: docs/README.md links /docs/alias, outside this repository',
        );
    });

    test('auditDocs: only evidence from this repository can admit a rooted address', () => {
        // Given - the disk found a license and a source folder outside the manual
        const tree = manual({
            pages: {
                'docs/guides/develop.md': '[terms](/LICENSE) [src](/src/) [unknown](/etc/x.md)',
            },
        });
        const known = { ...tree, rooted: ['LICENSE', 'src'] };

        // Then - only the missing address still needs repair
        expect(foundIn(known)).toStrictEqual([
            'no-cross-repository-link: docs/guides/develop.md links /etc/x.md, outside this repository',
        ]);
        expect(auditDocs(known)[0]?.message).toContain(
            'fix: link the page by its full https address',
        );
    });

    test('auditDocs: only manual Markdown pages belong to the map', () => {
        // Given - neither the other folder nor an asset under guides is a page
        const { 'docs/README.md': map = '' } = manual().pages;
        const links = '[other](../site/guides/wrong.md) [asset](guides/topic.pdf)';

        // Then - no missing page is inferred from either link
        expect(foundIn(manual({ pages: { 'docs/README.md': map + links } }))).toStrictEqual([]);
    });

    test('auditDocs: names a link that climbs out of the repository, once per page', () => {
        // Given - a page reaching a sibling twice, by a path from the disk, and staying inside
        const tree = manual({
            pages: {
                'docs/guides/develop.md':
                    '[a](../../../other/a.md) [b](../../../other/a.md) [c](/etc/x.md) [d](../../src/a.ts)',
            },
        });

        // Then - the two targets
        expect(foundIn(tree)).toStrictEqual([
            'no-cross-repository-link: docs/guides/develop.md links ../../../other/a.md, outside this repository',
            'no-cross-repository-link: docs/guides/develop.md links /etc/x.md, outside this repository',
        ]);
    });

    test('auditDocs: reads a map row once, and only rows that name a page', () => {
        // Given - a row written twice, one to a folder, one to an address and one to a heading
        const { 'docs/README.md': map = '' } = manual().pages;
        const rows =
            '[x](guides/gone.md) [x](guides/gone.md#a) [x](guides/) [x](https://a.example/guides/x.md) [x](#guides)';

        // Then - the dead one, once
        expect(foundIn(manual({ pages: { 'docs/README.md': `${map}${rows}` } }))).toStrictEqual([
            'map-matches-pages: the map links guides/gone.md, which has no file',
        ]);
    });

    test('auditDocs: counts the steps of a link, `.` and `//` aside, and leaves the README to another rule', () => {
        // Given - links that come back up exactly to the root, one that passes it, and a README that climbs
        const { pages } = manual();
        const tree = manual({
            pages: {
                'README.md': `${pages['README.md'] ?? ''}[x](../out.md)`,
                'docs/guides/test.md':
                    '[a](./../..//README.md) [b](a/.//../../../../out.md) [c](a/../../../README.md)',
            },
        });

        // Then - the one that leaves
        expect(foundIn(tree)).toStrictEqual([
            'no-cross-repository-link: docs/guides/test.md links a/.//../../../../out.md, outside this repository',
        ]);
    });

    test('auditDocs: lets a repository of content live with its README alone', () => {
        // Given - a repository with no code, no `docs/` and no brief, its README answering the newcomer or not
        const readmes = [
            '## Why it exists\n\n## How it works\n\n## Try it\n\n## Find your way\n',
            '## Why it exists\n\n## How it works\n\n## Find your way\n',
        ];
        const trees = readmes.map((text) => ({
            ...manual({ brief: null, content: true }),
            files: [],
            pages: { 'README.md': text },
        }));

        // Then - the four questions, and neither a manual, a brief nor a link to a map
        expect(trees.map((tree) => foundIn(tree))).toStrictEqual([
            [],
            ['readme-answers-the-newcomer: no section says how to try it'],
        ]);
    });

    test('auditDocs: asks a repository of content that has a manual for its map, not for the pages of a code base', () => {
        // Given - `docs/` holding one guide, then holding it with a map, a brief and a README that lead there
        const drop = ['docs/concepts/architecture.md', 'docs/guides/develop.md'];
        const bare = { ...manual({ content: true, drop }), brief: null, pages: {} };
        const led = manual({
            content: true,
            drop,
            pages: { 'docs/README.md': '[c](guides/test.md)' },
        });

        // Then - the way to the pages is asked for, and nothing about code
        expect([brokenIn(bare), brokenIn(led)]).toStrictEqual([
            [
                'docs/map-present docs/README.md',
                'docs/brief-routes-to-the-map CLAUDE.md',
                'docs/readme-answers-the-newcomer README.md',
            ],
            [],
        ]);
    });
});
