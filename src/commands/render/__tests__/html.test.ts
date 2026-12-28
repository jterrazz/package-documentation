import { describe, expect, test } from 'vitest';

import { bodyOf, documentOf } from '../html.js';

describe('html', () => {
    test('bodyOf: anchors headings as GitHub does, and leaves the frontmatter out', () => {
        // Given - a page with a frontmatter and two headings of one name
        const body = bodyOf('---\nname: x\n---\n\n# Try `it`!\n\n## A\n\n## A\n');

        // Then - three anchored headings
        expect(body).toBe(
            '<h1 id="try-it">Try <code>it</code>!</h1>\n<h2 id="a">A</h2>\n<h2 id="a-1">A</h2>\n',
        );
    });

    test('bodyOf: keeps the placeholder in a code heading', () => {
        // Given - the manual includes a literal element name
        const page = bodyOf('## `docker/<service>/init.sql`');

        // Then - a link made by the linter reaches this heading
        expect(page).toContain(
            '<h2 id="dockerserviceinitsql"><code>docker/&lt;service&gt;/init.sql</code></h2>',
        );
    });

    test('bodyOf: draws a callout, and keeps a quote a quote', () => {
        // Given - one of each
        const body = bodyOf('> [!NOTE]\n> Said **once**.\n\nText.\n\n> Quoted.\n');

        // Then - the callout has GitHub's classes and its title
        expect(body).toBe(
            '<div class="markdown-alert markdown-alert-note"><p class="markdown-alert-title">Note</p>\n<p>Said <strong>once</strong>.</p>\n</div>\n<p>Text.</p>\n<blockquote>\n<p>Quoted.</p>\n</blockquote>\n',
        );
    });

    test('documentOf: reads the pictures from the folder of the page, whatever its name holds', () => {
        // Given - a folder with a space
        const page = documentOf('Text.', '/a b/docs');

        // Then - its address, and the width of the screen as the width of the page
        expect([
            page.includes('<base href="file:///a%20b/docs/">'),
            page.includes('<meta name="viewport" content="width=device-width">'),
            page.includes('<main class="markdown-body"><p>Text.</p>\n</main>'),
        ]).toStrictEqual([true, true, true]);
    });
});
