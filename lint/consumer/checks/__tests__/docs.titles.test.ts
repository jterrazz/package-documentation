import { describe, expect, test } from 'vitest';

import { ending, opening } from '../docs.titles.js';
import { fixesOf, foundBy } from './docs.page.fixtures.js';

const OPENING = 'page-opens-with-a-sentence';

const ENDING = 'page-ends-with-next';

const header = (after: string): string =>
    `<h1 align="center">\n  <img src="l.svg" alt=""><br>\n  A\n</h1>\n\n<p>\n  <a href="#b">B</a> ·\n</p>\n\n![The whole screen](s.webp)\n\n${after}`;

const next = (body: string): string[] => foundBy(ending, `# A\n\nText.\n\n## Next\n\n${body}`);

describe('docs.titles', () => {
    test('opening: names what stands between a title and its first sentence', () => {
        // Given - a page opening on each kind of block, and three that open on a sentence
        const openings = [
            '# A\n\n## B\n\nText.',
            '# A\n\n| x |\n| - |\n',
            '# A\n\n```sh\nrun\n```\n',
            '# A\n\n- one\n',
            '# A\n\nA sentence.\n\n## B',
            'A\n===\n\n> [!NOTE]\n> Said.',
            '## No title\n\n- one',
            '# Alone',
        ].map((page) => foundBy(opening, page));

        // Then - the first four are told what a reader met instead
        expect(openings).toStrictEqual([
            [`3 ${OPENING}: another heading follows the title`],
            [`3 ${OPENING}: a table follows the title`],
            [`3 ${OPENING}: a fenced block follows the title`],
            [`3 ${OPENING}: a list follows the title`],
            [],
            [],
            [],
            [],
        ]);
    });

    test('opening: lets a README show its header first, and no other page', () => {
        // Given - a logo, a row of links and a picture above the first block

        // Then - the README is judged on what follows, and a guide on the picture's tag
        expect([
            foundBy(opening, header('One sentence.'), 'README.md'),
            foundBy(opening, header('## Why'), 'README.md'),
            foundBy(opening, '# A\n\n![x y z](s.webp)\n\n## B', 'docs/README.md'),
            foundBy(opening, '# A\n\n- one', 'CLAUDE.md'),
        ]).toStrictEqual([
            [],
            [`12 ${OPENING}: another heading follows the title`],
            [`5 ${OPENING}: another heading follows the title`],
            [],
        ]);
    });

    test('ending: asks a page read through for one to three next steps that say what they lead to', () => {
        // Given - a page ending on each mistake, and one that ends well
        const link = '- [B](b.md) shows the rest.';

        // Then - each is told apart
        expect([
            foundBy(ending, '# A\n\nText.\n'),
            foundBy(ending, '# A\n\n## Next\n\n- [B](b.md) more.\n\n## Notes\n'),
            foundBy(ending, 'Text.'),
            next('Nothing.'),
            next(`${link}\n${link}\n${link}\n${link}\n`),
            next(`${link}\n- [C](c.md)\n`),
            next(`${link}\n`),
            next('[B](b.md) shows the rest.\n\n### Later\n\nMore.'),
        ]).toStrictEqual([
            [`1 ${ENDING}: the page ends on \`A\``],
            [`7 ${ENDING}: the page ends on \`Notes\``],
            [`1 ${ENDING}: the page ends on no section`],
            [`5 ${ENDING}: \`## Next\` holds 0 links`],
            [`5 ${ENDING}: \`## Next\` holds 4 links`],
            [`5 ${ENDING}: 1 link(s) of \`## Next\` stand alone`],
            [],
            [],
        ]);
    });

    test('ending: asks nothing of a page that is looked up', () => {
        // Given - a reference and the README
        const pages = ['docs/reference/api.md', 'README.md'].map((path) =>
            foundBy(ending, '# A\n', path),
        );

        // Then - neither owes a next step
        expect(pages).toStrictEqual([[], []]);
    });

    test('opening: closes the header of a README on a blank line, and reads the line under its title', () => {
        // Given - a paragraph of HTML and what follows it, with and without a blank line
        const html = '# A\n\n<p>\n  words\n</p>\n';

        // Then - a list is the first thing said, wherever the header ended
        expect([
            foundBy(opening, `${html}   \n- one`, 'README.md'),
            foundBy(opening, `${html}- one`, 'README.md'),
            foundBy(opening, '# A\n![x](a.png)\n- one', 'README.md'),
            foundBy(opening, '# A\n\n- one', 'README.md'),
            foundBy(opening, '# A\n![x](a.png)\n- one'),
        ]).toStrictEqual([
            [`7 ${OPENING}: a list follows the title`],
            [],
            [`3 ${OPENING}: a list follows the title`],
            [`3 ${OPENING}: a list follows the title`],
            [],
        ]);
    });

    test('ending: reads each item apart, numbered, indented or a paragraph, up to three', () => {
        // Given - a silent link beside one that speaks, in each writing
        const said = '[B](b.md) shows the rest.';
        const alone = '[C](c.md) a';
        const endings = [
            next(`- ${said}\n- ${said}\n- ${said}`),
            next(`10. ${said}\n11. ${alone}`),
            next(`1) ${said}\n2) ${alone}`),
            next(`- ${said}\n  - ${alone}`),
            next(`${said}\n  \n${alone}`),
            next(`${said}\n\n${alone}`),
            next(`${said}\n${alone}`),
            next('- [C](c.md) <b></b>'),
            next('- a[C](c.md)b<b></b>c'),
        ];

        // Then - the silent one is told but in one paragraph
        const silent = [`5 ${ENDING}: 1 link(s) of \`## Next\` stand alone`];
        expect(endings).toStrictEqual([
            [],
            silent,
            silent,
            silent,
            silent,
            silent,
            [],
            silent,
            silent,
        ]);
    });

    test('ending: says how many links to keep', () => {
        // Given - a last section with none
        // Then - one to three
        expect(fixesOf(ending, '# A\n\n## Next\n\nNothing.')).toStrictEqual([
            'keep one to three, the ones the reader needs now; the map lists the rest',
        ]);
    });
});
