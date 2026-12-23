import { describe, expect, test } from 'vitest';

import { dashes, finishable, plainWords, vagueLinks } from '../docs.words.js';
import { foundBy } from './docs.page.fixtures.js';

const words = (count: number): string => Array.from({ length: count }, () => 'word').join(' ');

describe('docs.words', () => {
    test('dashes: finds what punctuates a sentence, and leaves a range, a quote and code', () => {
        // Given - each dash where it speaks and where it does not
        const page = [
            'One — two – three.',
            'Pages 3–5, `a — b`.',
            '> Quoted — words.',
            '<!-- — -->',
            'Ends –',
        ];

        // Then - three speak
        expect(foundBy(dashes, page)).toStrictEqual([
            '1 prose-has-no-dash: an em dash punctuates the sentence',
            '1 prose-has-no-dash: an en dash punctuates the sentence',
            '5 prose-has-no-dash: an en dash punctuates the sentence',
        ]);
    });

    test('plainWords: finds a word in any case and across a line, never inside another, in quotes or in a record', () => {
        // Given - two words to avoid, one of them a phrase and one holding a sign of patterns
        const rule = plainWords({ 'c++': 'C', 'the founder': 'you' });
        const page =
            'Ask The\nfounder. The founders differ, `the founder` too.\n\n> the founder\n\nC++ here, c there.';

        // Then - the pages a reader opens are told, a record and a brief are not
        expect([
            foundBy(rule, page),
            foundBy(rule, page, 'docs/decisions/001-a.md'),
            foundBy(rule, page, 'docs/decisions/notes.md'),
            foundBy(rule, page, 'CLAUDE.md'),
        ]).toStrictEqual([
            [
                '6 word-is-plain: the page says `c++`',
                '1 word-is-plain: the page says `the founder`',
            ],
            [],
            [],
            [],
        ]);
    });

    test('finishable: counts the words of a page, its tables and its code aside', () => {
        // Given - a page at the limit with a long table and a long block, and one word more
        const aside = `| ${words(90)} |\n| - |\n\n\`\`\`text\n${words(90)}\n\`\`\`\n`;

        // Then - only the second is too long, and a reference may be
        expect([
            foundBy(finishable, `${words(2000)}\n\n${aside}`),
            foundBy(finishable, `${words(2001)}\n\n${aside}`),
            foundBy(finishable, words(3000), 'docs/reference/a.md'),
        ]).toStrictEqual([
            [],
            ['1 page-is-finishable: the page runs 2001 words, over the limit of 2000'],
            [],
        ]);
    });

    test('vagueLinks: finds a link that names no place, in Markdown and in HTML', () => {
        // Given - vague links, bare addresses, and links that say where they go
        const page = [
            'Click [here](a.md), [**this page**.](a.md) or <a href="a.md">Link</a>.',
            '[https://a.example/b](https://a.example/b) [`www.b.example`](https://b.example)',
            '<https://a.example> [The guide](a.md) ![here](a.png) [here it is](a.md)',
        ];

        // Then - the five that say nothing
        expect(foundBy(vagueLinks, page)).toStrictEqual([
            '1 link-says-where: a link reads `here`',
            '1 link-says-where: a link reads `this page`',
            '1 link-says-where: a link reads `Link`',
            '2 link-says-where: a link reads `https://a.example/b`',
            '2 link-says-where: a link reads `www.b.example`',
        ]);
    });

    test('dashes: gives them in the order they are read', () => {
        // Given - an en dash before an em dash
        // Then - the first one first
        expect(foundBy(dashes, 'One – two\n\nThree — four')).toStrictEqual([
            '1 prose-has-no-dash: an en dash punctuates the sentence',
            '3 prose-has-no-dash: an em dash punctuates the sentence',
        ]);
    });

    test('plainWords: reads a phrase whatever the spaces its setting holds', () => {
        // Given - a phrase set with spaces around and inside it
        const rule = plainWords({ ' the   boss ': 'you' });

        // Then - found as it is written on the page
        expect(foundBy(rule, 'Ask the boss.')).toStrictEqual([
            '1 word-is-plain: the page says ` the   boss `',
        ]);
    });

    test('finishable: leaves out an indented table, and counts a line that only holds a bar', () => {
        // Given - a page at the limit, then the same with a bar in a sentence
        const page = words(2000);

        // Then - signs count for nothing, words after a bar do
        expect([
            foundBy(finishable, `${page}\n\n  | cell | cell |\n\n* & %`),
            foundBy(finishable, `${page}\n\nmore | or less`),
        ]).toStrictEqual([
            [],
            ['1 page-is-finishable: the page runs 2003 words, over the limit of 2000'],
        ]);
    });

    test('vagueLinks: reads a link through every sign that ends it', () => {
        // Given - more than one sign
        // Then - still a link that says nothing
        expect(foundBy(vagueLinks, '[here...](a.md)')).toStrictEqual([
            '1 link-says-where: a link reads `here`',
        ]);
    });
});
