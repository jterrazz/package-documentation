import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { describe, expect, test } from 'vitest';

import { readDocsTree } from '../docs-tree.js';

const CODE = { content: false, publishable: false };

function repository(files: Readonly<Record<string, string>>): string {
    const root = mkdtempSync(join(tmpdir(), 'docs-tree-'));
    for (const [path, text] of Object.entries(files)) {
        mkdirSync(join(root, dirname(path)), { recursive: true });
        writeFileSync(join(root, path), text);
    }

    return root;
}

describe('docs-tree', () => {
    test('readDocsTree: keeps local destinations outside the manual that a page actually names', () => {
        // Given - an encoded name, a directory and an unrelated file in the same repository
        const root = repository({
            'docs/guides/test.md':
                '[A](/LICENSE) [B](/src/) [C](/src/one%20file.ts#topic) [D](/etc/x.md) [E](/alias) [F](/../src/)',
            LICENSE: 'terms',
            'src/one file.ts': 'run()',
            'other.txt': 'other',
        });
        symlinkSync(join(root, '..'), join(root, 'alias'));
        writeFileSync(
            join(root, 'docs', 'other.md'),
            `[local](../other.txt) [return](/../${basename(root)}/other.txt)`,
        );

        // Then - an alias for the parent cannot turn it into a file of this repository
        expect(readDocsTree(root, CODE)).toMatchObject({
            rooted: ['LICENSE', 'src', 'src/one file.ts'],
        });
    });

    test('readDocsTree: reads the manual, its pages and the README, and what the settings declare', () => {
        // Given - a manual with a picture, a page out of it, and a brief
        const root = repository({
            'CLAUDE.md': 'brief',
            'README.md': 'readme',
            'docs/README.md': 'map',
            'docs/_assets/a.svg': 'picture',
            'docs/guides/test.md': 'guide',
            'notes.md': 'notes',
        });

        // Then - each path sorted, a folder with its slash, and the text of the pages alone
        expect(readDocsTree(root, { content: true, publishable: true })).toStrictEqual({
            brief: 'brief',
            content: true,
            files: [
                'docs/',
                'docs/README.md',
                'docs/_assets/',
                'docs/_assets/a.svg',
                'docs/guides/',
                'docs/guides/test.md',
            ],
            pages: {
                'README.md': 'readme',
                'docs/README.md': 'map',
                'docs/guides/test.md': 'guide',
            },
            rooted: [],
            secondBrief: false,
            ships: { dockerfile: false, infrastructure: false, publishable: true },
        });
    });

    test('readDocsTree: reads an empty repository as one that holds nothing', () => {
        // Given - an empty folder
        // Then - no page, and no reason to ask for a release guide
        expect(readDocsTree(repository({}), CODE)).toStrictEqual({
            brief: null,
            content: false,
            files: [],
            pages: {},
            rooted: [],
            secondBrief: false,
            ships: { dockerfile: false, infrastructure: false, publishable: false },
        });
    });

    test('readDocsTree: finds what ships at the root or in one member, whatever the others hold', () => {
        // Given - an image and a deployment at the root, in one member of two, in a member nobody named, and a file named almost alike
        const trees = [
            readDocsTree(repository({ '.infrastructure/a.yaml': '', 'Dockerfile.web': '' }), CODE),
            readDocsTree(
                repository({ 'a/x.ts': '', 'b/.infrastructure/a.yaml': '', 'b/Dockerfile': '' }),
                {
                    ...CODE,
                    members: ['a', 'b'],
                },
            ),
            readDocsTree(repository({ 'b/.infrastructure/a.yaml': '', 'b/Dockerfile': '' }), CODE),
            readDocsTree(repository({ Dockerfiles: '', 'my.Dockerfile': '' }), CODE),
        ];

        // Then - the first two ship
        expect(trees.map(({ ships }) => [ships.dockerfile, ships.infrastructure])).toStrictEqual([
            [true, true],
            [true, true],
            [false, false],
            [false, false],
        ]);
    });

    test('readDocsTree: takes an AGENTS.md for a second brief, unless both names open one text', () => {
        // Given - two files, a link each way, and an AGENTS.md alone
        const two = repository({ 'AGENTS.md': 'a', 'CLAUDE.md': 'b' });
        const toClaude = repository({ 'CLAUDE.md': 'b' });
        symlinkSync('CLAUDE.md', join(toClaude, 'AGENTS.md'));
        const toAgents = repository({ 'AGENTS.md': 'a' });
        symlinkSync('AGENTS.md', join(toAgents, 'CLAUDE.md'));
        const alone = repository({ 'AGENTS.md': 'a' });

        // Then - two texts are two briefs, and a name for the other is not
        expect(
            [two, toClaude, toAgents, alone].map((root) => readDocsTree(root, CODE).secondBrief),
        ).toStrictEqual([true, false, false, true]);
    });
});
