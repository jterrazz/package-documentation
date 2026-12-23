import { describe, expect, test } from 'vitest';

import { readPage } from '../../../kit/project/page.js';
import { airlessFences, flatSections, longBlocks } from '../docs.blocks.js';
import { foundBy } from './docs.page.fixtures.js';

const lines = (count: number, text = 'word'): string[] => Array.from({ length: count }, () => text);

describe('docs.blocks', () => {
    test('longBlocks: a paragraph or an item over twelve lines, a blank line, an item and a table each closing one', () => {
        // Given - blocks at the limit and over it
        const page = [
            ...lines(13),
            '',
            ...lines(12),
            '- item',
            ...lines(12),
            '| a |',
            '## Title',
            ...lines(12),
        ];

        // Then - the first paragraph and the item are named where they start
        expect(foundBy(longBlocks, page)).toStrictEqual([
            '1 prose-block-is-short: a block of 13 lines, over the limit of 12',
            '27 prose-block-is-short: a block of 13 lines, over the limit of 12',
        ]);
    });

    test('flatSections: over thirty lines of prose with nothing to break them', () => {
        // Given - a long section, then the same with a subheading, with a list, and at the limit
        const section = (title: string, ...extra: string[]): string[] => [
            `## ${title}`,
            ...lines(31),
            ...extra,
        ];
        const page = [
            '# Page',
            ...lines(40),
            ...section('Long', '| a |', ''),
            ...section('Cut', '### Sub'),
            ...section('Listed', '- item'),
            '## Short',
            ...lines(30),
        ];

        // Then - only the first is flat, and the title's own text is none
        expect(foundBy(flatSections, page)).toStrictEqual([
            '42 long-section-has-subheadings: `## Long` runs 31 lines of prose with no subheading and no list',
        ]);
    });

    test('airlessFences: over fifteen lines with no blank one, and the break a formatter keeps', () => {
        // Given - a run whose middle sits after an opener, one no break survives, and one that breathes
        const middle = [...lines(8), 'call(', ...lines(7)];
        const page = [
            '```ts',
            ...middle,
            '```',
            '```ts',
            ...lines(16, 'a('),
            '```',
            '```ts',
            ...lines(15),
            '',
            ...lines(15),
            '```',
        ].join('\n');
        const fixes = airlessFences({
            ...({
                cited: '',
                headings: [],
                links: [],
                path: 'a.md',
                prose: '',
                text: page,
            } as const),
            fences: [
                { language: 'ts', line: 1, lines: middle },
                { language: 'ts', line: 19, lines: lines(16, 'a(') },
            ],
        }).map(({ fix }) => fix);

        // Then - each long run is named at its fence, with the line to open
        expect([foundBy(airlessFences, page), fixes]).toStrictEqual([
            [
                '1 fenced-run-is-short: a fenced block runs 16 lines unbroken, over the limit of 15',
                '19 fenced-run-is-short: a fenced block runs 16 lines unbroken, over the limit of 15',
            ],
            [
                'leave a blank line after line 9, or show less',
                'show less: keep the lines the page explains',
            ],
        ]);
    });

    test('longBlocks: reads a line of spaces as a blank one, and closes the last block with the page', () => {
        // Given - two short blocks a line of spaces separates, then a long one that ends the page
        const page = [...lines(7), '   ', ...lines(7), '', ...lines(13)];

        // Then - only the last is long
        expect(foundBy(longBlocks, page)).toStrictEqual([
            '17 prose-block-is-short: a block of 13 lines, over the limit of 12',
        ]);
    });

    test('flatSections: counts neither a blank line nor the hashes of a longer title', () => {
        // Given - thirty lines of prose among lines of spaces
        const page = ['## Long  ', ...lines(30).flatMap((line) => [line, '  '])];

        // Then - at the limit, then over it, the title trimmed
        expect([
            foundBy(flatSections, page),
            foundBy(flatSections, [...page, 'word']),
        ]).toStrictEqual([
            [],
            [
                '1 long-section-has-subheadings: `## Long` runs 31 lines of prose with no subheading and no list',
            ],
        ]);
    });

    test('airlessFences: a line of spaces lets a block breathe', () => {
        // Given - two runs a line of spaces separates
        const page = ['```ts', ...lines(9), '   ', ...lines(9), '```'];

        // Then - neither is long
        expect(foundBy(airlessFences, page)).toStrictEqual([]);
    });

    test('airlessFences: never offers the end of the block as a place to breathe', () => {
        // Given - sixteen lines whose only break a formatter keeps is after the last
        const body = [...lines(15, 'a('), 'word'];
        const [found] = airlessFences(readPage('a.md', ['```ts', ...body, '```'].join('\n')));

        // Then - less to show
        expect(found?.fix).toBe('show less: keep the lines the page explains');
    });
});
