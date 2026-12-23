import { describe, expect, test } from 'vitest';

import { auditDocs } from '../docs.js';
import { brokenIn, foundIn, manual } from './docs.manual.fixtures.js';

const rows = (...paths: string[]): string =>
    ['concepts/architecture.md', 'guides/develop.md', 'guides/test.md', ...paths]
        .map((path) => `[x](${path})`)
        .join(' ');

describe('docs.pages', () => {
    test('auditPages: asks for the three pages every manual owes', () => {
        // Given - a manual without its architecture
        const tree = manual({
            drop: ['docs/concepts/architecture.md'],
            pages: { 'docs/README.md': '[b](guides/develop.md) [c](guides/test.md)' },
        });

        // Then - it is named, with what to do about it
        expect(auditDocs(tree)).toStrictEqual([
            {
                message:
                    'found: docs/concepts/architecture.md is missing · why: these are the three questions every contributor asks on the first day · fix: write it, and link it from the map · read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#required-pages-present',
                path: 'docs/concepts/architecture.md',
                rule: 'docs/required-pages-present',
            },
        ]);
    });

    test('auditPages: asks a repository that ships for its release guide, and says what it ships', () => {
        // Given - each way to ship, and the guide written
        const ships = { dockerfile: false, infrastructure: false, publishable: false };
        const trees = [
            manual({ ships: { ...ships, dockerfile: true } }),
            manual({ ships: { ...ships, infrastructure: true } }),
            manual({ ships: { ...ships, publishable: true } }),
            manual({
                add: ['docs/guides/release.md'],
                pages: { 'docs/README.md': rows('guides/release.md') },
                ships: { ...ships, publishable: true },
            }),
        ];

        // Then - three are told, the fourth is not
        const missing =
            'release-guide-present-when-shipping: docs/guides/release.md is missing, and this repository ships';
        expect(trees.map((tree) => foundIn(tree))).toStrictEqual([
            [`${missing} an image (a Dockerfile)`],
            [`${missing} a deployment (.infrastructure/)`],
            [`${missing} a package (it declares a library or a cli)`],
            [],
        ]);
    });

    test('auditPages: names a page for its subject, in kebab-case, flat in its section', () => {
        // Given - a numbered page, one in capitals, one named for its state, and a nested folder
        const added = ['reference/01-api.md', 'reference/Api.md', 'reference/api-draft.md'];
        const tree = manual({
            add: [
                'docs/reference/',
                ...added.map((path) => `docs/${path}`),
                'docs/reference/deep/',
                'docs/reference/deep/Wip.md',
            ],
            pages: { 'docs/README.md': rows(...added) },
        });

        // Then - each is told, and what the nested folder holds is not told twice
        expect(brokenIn(tree)).toStrictEqual([
            'docs/section-is-flat docs/reference/deep/',
            'docs/page-named-in-kebab-case docs/reference/01-api.md',
            'docs/page-named-in-kebab-case docs/reference/Api.md',
            'docs/page-names-a-subject docs/reference/api-draft.md',
        ]);
    });

    test('auditPages: names a folder once, however deep the ones below it', () => {
        // Given - a folder in a folder
        const tree = manual({
            add: ['docs/reference/', 'docs/reference/a/', 'docs/reference/a/b/'],
        });

        // Then - the first alone
        expect(brokenIn(tree)).toStrictEqual(['docs/section-is-flat docs/reference/a/']);
    });
});
