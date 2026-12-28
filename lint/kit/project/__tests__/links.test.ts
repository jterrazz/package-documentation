import { describe, expect, test } from 'vitest';

import { climbsOut, htmlAnchors, linksOf, localTarget } from '../links.js';

describe('links', () => {
    test('a tag starts again after a comparison in prose', () => {
        // Given - an unquoted less-than before each tag and two comparisons inside a title
        const tag = '<img title="4 < 5 and 7 > 6" src="missing.png" alt="The sample diagram">';
        const prefix = 'If x<y then ';
        const sample = `${prefix}${tag} <input src="irrelevant">`;

        // Then - only the real picture and nonempty destinations survive
        expect(linksOf(sample, sample)).toStrictEqual([
            {
                form: 'html',
                image: true,
                label: 'The sample diagram',
                offset: prefix.length,
                target: 'missing.png',
            },
        ]);
        expect(
            htmlAnchors('If x<y id="ghost" then <a id="real"></a> <span id="" name=""></span>'),
        ).toStrictEqual(['real']);
    });

    test('counts root segments from the start of the target and reads a video source', () => {
        // Given - the last slash cannot turn a relative folder into a rooted one
        const base = 'docs/guide.md';
        const embed = '<video src="demo.mov"></video>';

        // Then - only the rooted traversal escapes
        expect([climbsOut(base, '/../asset'), climbsOut(base, '../asset/')]).toStrictEqual([
            true,
            false,
        ]);
        expect(linksOf(embed, embed)).toStrictEqual([
            { form: 'html', image: true, label: '', offset: 0, target: 'demo.mov' },
        ]);
    });

    test('only reads actual link attributes, including a bare value and a quoted example', () => {
        // Given - a custom tag, two lookalikes, then an image and a local link
        const image = `<IMG hidden title='use src="wrong"' Alt='the view' Src = 'good.png'>`;
        const link = '<a data-href="wrong" href=go?q=1>Next</a>';
        const prefix =
            '<a-card href="ghost"></a-card><a data-href=hint>data</a><img data-src="ghost">';
        const text = prefix + image + link;

        // Then - a label retains its position even when a value contains markup
        expect(linksOf(text, text)).toStrictEqual([
            {
                form: 'html',
                image: true,
                label: 'the view',
                offset: prefix.length,
                target: 'good.png',
            },
            {
                form: 'html',
                image: false,
                label: 'Next',
                offset: prefix.length + image.length,
                target: 'go?q=1',
            },
        ]);
    });

    test('localTarget: a path and an anchor apart, and nothing for an address elsewhere', () => {
        // Given - relative, encoded, anchored and absolute targets
        const targets = [
            'a%20b.md?plain=1#caf%C3%A9',
            '#part',
            '/x.md',
            '100%.md',
            'https://a.example/b',
            '//cdn.example/x',
            'mailto:a@b.example',
        ].map((target) => localTarget(target));

        // Then - only a place of this repository has a path
        expect(targets).toStrictEqual([
            { anchor: 'café', path: 'a b.md' },
            { anchor: 'part', path: '' },
            { anchor: '', path: '/x.md' },
            { anchor: '', path: '100%.md' },
            null,
            null,
            null,
        ]);
    });
});
