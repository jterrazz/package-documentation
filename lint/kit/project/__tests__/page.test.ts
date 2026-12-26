import { describe, expect, test } from 'vitest';

import {
    anchorsOfPage,
    isDecisionRecord,
    isReaderPage,
    isReadThrough,
    positionAt,
    readPage,
} from '../page.js';

describe('page', () => {
    test('readPage: headings of the three writings carry the anchor GitHub gives them, a repeated one numbered', () => {
        // Given - a page mixing `#`, underlines and HTML, with code, an accent, a link and a twin
        const page = readPage(
            'a.md',
            [
                '---',
                'name: x',
                '---',
                '',
                '# Try `npm run x`: it works!',
                '',
                'Über _the_ [map](b.md)',
                '===',
                '',
                '<h2 align="center">Find <b>it</b></h2>',
                '',
                '## Find it ##',
                '',
                '```sh',
                '# no heading',
                '```',
                '',
                '- item',
                '---',
            ].join('\n'),
        );

        // Then - each is named as its address is
        expect(page.headings).toStrictEqual([
            {
                level: 1,
                line: 5,
                slug: 'try-npm-run-x-it-works',
                text: 'Try `npm run x`: it works!',
            },
            { level: 1, line: 7, slug: 'über-the-map', text: 'Über _the_ [map](b.md)' },
            { level: 2, line: 10, slug: 'find-it', text: 'Find <b>it</b>' },
            { level: 2, line: 12, slug: 'find-it-1', text: 'Find it' },
        ]);
    });

    test('readPage: links and pictures of Markdown and HTML, labelled by what the page shows, none from code or a comment', () => {
        // Given - every way to write one, beside three that are code or comments
        const page = readPage(
            'a.md',
            [
                'See [`docs/`](docs/README.md "the map") and [![Logo of it](a.png)](<b c.md>).',
                '<a href="#top">Up</a> <img src=\'x.svg\'> <a name="here"></a>',
                '<picture><source srcset="d.webp 1x, e.webp 2x"><img src="l.webp" alt="A desk"></picture>',
                '<https://a.example> `[no](no.md)` <!-- [no](no.md) -->',
                '',
                '[ref]: other.md#part',
                '',
                '~~~~md',
                '~~~',
                '[no](no.md)',
                '~~~~',
            ].join('\n'),
        );

        // Then - each with its form, its label and its target
        expect(
            page.links.map(({ form, image, label, target }) => [form, image, label, target]),
        ).toStrictEqual([
            ['markdown', false, '`docs/`', 'docs/README.md'],
            ['markdown', false, '![Logo of it](a.png)', 'b c.md'],
            ['markdown', true, 'Logo of it', 'a.png'],
            ['html', false, 'Up', '#top'],
            ['html', true, null, 'x.svg'],
            ['html', true, '', 'd.webp'],
            ['html', true, '', 'e.webp'],
            ['html', true, 'A desk', 'l.webp'],
            ['autolink', false, 'https://a.example', 'https://a.example'],
            ['reference', false, 'ref', 'other.md#part'],
        ]);
    });

    test('readPage: fences keep their language, line and text, and leave every offset of the prose in place', () => {
        // Given - a fence in a list, one with no language, a generated region and a page that ends open
        const text =
            'a\n\n- b\n\n    ```sh\n    run\n    ```\n\n<!-- GENERATED:x -->\n— no\n<!-- /GENERATED:x -->\n\n```\nleft open';
        const page = readPage('a.md', text);

        // Then - two fences, and a prose as long as the page
        expect([page.fences, page.prose.length, page.prose.trim()]).toStrictEqual([
            [
                { language: 'sh', line: 5, lines: ['    run'] },
                { language: '', line: 13, lines: ['left open'] },
            ],
            text.length,
            'a\n\n- b',
        ]);
    });

    test('readPage: a wide generated row leaves the next quoted list fence and link in place', () => {
        // Given - the generated row turns into one long line of spaces
        const text = [
            '<!-- GENERATED:table -->',
            `| ${'x'.repeat(300_000)} |`,
            '<!-- /GENERATED:table -->',
            '> 12)   ~~~ts',
            '> [code](hidden.md)',
            '>       ~~~',
            '[Next](next.md)',
        ].join('\n');
        const page = readPage('a.md', text);

        // Then - only the link outside the fence is visible, at its original offset
        expect([page.fences, page.links.map(({ offset }) => offset)]).toStrictEqual([
            [{ language: 'ts', line: 4, lines: ['> [code](hidden.md)'] }],
            [text.indexOf('[Next]')],
        ]);
    });

    test('readPage: a carriage return inside the fence info leaves the following link visible', () => {
        // Given - only the part before the carriage return looks like a fence opener
        const page = readPage('a.md', '~~~ts\rtitle\n[Next](next.md)');

        // Then - the whole line stays in the prose
        expect([page.fences, page.links.map(({ target }) => target)]).toStrictEqual([
            [],
            ['next.md'],
        ]);
    });

    test('anchorsOfPage: the headings and the ids of HTML', () => {
        // Given - a heading, an id and a name
        const page = readPage('a.md', '# One\n\n<a id="two"></a> <p name=\'three\'>x</p>\n');

        // Then - the three may follow a `#`
        expect([...anchorsOfPage(page)]).toStrictEqual(['one', 'two', 'three']);
    });

    test('positionAt: the line and the column of an offset, from 1', () => {
        // Given - offsets at the start, inside and after a line break
        const positions = [0, 1, 3, 5].map((offset) => positionAt('ab\ncde', offset));

        // Then - each as an editor counts it
        expect(positions).toStrictEqual([
            { column: 1, line: 1 },
            { column: 2, line: 1 },
            { column: 1, line: 2 },
            { column: 3, line: 2 },
        ]);
    });

    test('isReaderPage, isReadThrough and isDecisionRecord: sort a page by who reads it', () => {
        // Given - a page of each kind
        const kinds = [
            'README.md',
            'apps/web/README.md',
            'docs/README.md',
            'docs/guides/test.md',
            'docs/reference/api.md',
            'docs/decisions/001-x.md',
            'docs/decisions/_template.md',
            'skills/x/SKILL.md',
            'CLAUDE.md',
        ].map((path) =>
            [
                isReaderPage(path) ? 'reader' : '',
                isReadThrough(path) ? 'through' : '',
                isDecisionRecord(path) ? 'record' : '',
            ].join(''),
        );

        // Then - each falls where its rules are
        expect(kinds).toStrictEqual([
            'reader',
            'reader',
            'reader',
            'readerthrough',
            'reader',
            'record',
            '',
            '',
            '',
        ]);
    });

    test('readPage: reads `srcset` through its spaces, an anchor with no `href`, and a link nobody closed', () => {
        // Given - tags written loosely
        const page = readPage(
            'a.md',
            '<img alt="x" srcset=" a.png   1x , b.png,"> <a name="n">N</a> <a href="c.md">open',
        );

        // Then - each address, clean
        expect(page.links.map(({ label, target }) => [label, target])).toStrictEqual([
            ['x', 'a.png'],
            ['x', 'b.png'],
            ['open', 'c.md'],
        ]);
    });

    test('isReaderPage and isReadThrough: read a whole path', () => {
        // Given - paths that only hold one
        const paths = ['README.md.bak', 'docs/guides/a.md.bak', 'home/docs/guides/a.md'];

        // Then - none is
        expect(paths.map((path) => [isReaderPage(path), isReadThrough(path)])).toStrictEqual([
            [false, false],
            [true, false],
            [false, false],
        ]);
    });

    test('readPage: reads the attributes of a tag in any case, over two lines, whichever quote closes them', () => {
        // Given - a tag as another tool writes it
        const page = readPage(
            'a.md',
            '<IMG SRC="a.png" ALT="It\'s\nhere"> ![a [b](c.md) d](e.png)',
        );

        // Then - its whole text; a picture holds no link
        expect(page.links.map(({ label, target }) => [label, target])).toStrictEqual([
            ["It's\nhere", 'a.png'],
            ['a [b](c.md) d', 'e.png'],
        ]);
    });
});
