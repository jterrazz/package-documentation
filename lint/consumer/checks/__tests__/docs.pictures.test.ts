import { describe, expect, test } from 'vitest';

import { alternativeTexts, themes } from '../docs.pictures.js';
import { fixesOf, foundBy } from './docs.page.fixtures.js';

describe('docs.pictures', () => {
    test('alternativeTexts: asks each picture for three words, but a logo inside the title', () => {
        // Given - pictures with no text, too little and enough, and a source, which has none of its own
        const page = [
            '<h1><img src="logo.svg" alt=""> Name</h1>',
            '![](a.png) ![A phone](a.png) ![A phone at night](a.png)',
            '<img src="a.png"> <img src="a.png" alt="">',
            '<picture><source srcset="d.webp"><img src="l.webp" alt="The queue on a phone"></picture>',
        ];

        // Then - the four that say too little
        const name = 'picture-has-alternative-text';
        expect([
            foundBy(alternativeTexts, page),
            foundBy(alternativeTexts, page, 'home/wiki/a.md'),
        ]).toStrictEqual([
            [
                `2 ${name}: a picture has no alternative text`,
                `2 ${name}: a picture says only \`A phone\``,
                `3 ${name}: a picture has no alternative text`,
                `3 ${name}: a picture has no alternative text`,
            ],
            [],
        ]);
    });

    test('themes: asks a light picture for its dark twin, in one `<picture>`', () => {
        // Given - a pair in one block, a pair shown apart, and a picture whose twin nobody saved
        const saved = new Set(['docs/_assets/hero-dark.webp', 'docs/_assets/hero-light.webp']);
        const rule = themes((path) => saved.has(path));
        const page = [
            '<picture><source srcset="../_assets/hero-dark.webp"><img src="../_assets/hero-light.webp" alt="x"></picture>',
            '![x](../_assets/hero-light.webp)',
            '![x](../_assets/map-dark.png) ![x](../_assets/plain.png)',
        ];

        // Then - the pair passes, and each other says what is missing
        expect([foundBy(rule, page), foundBy(rule, page, 'home/a.md')]).toStrictEqual([
            [
                '2 picture-follows-the-theme: hero-light.webp is shown without hero-dark.webp',
                '3 picture-follows-the-theme: map-dark.png has no twin',
            ],
            [],
        ]);
    });

    test('alternativeTexts: counts words, not letters nor signs, and reads a video as no picture', () => {
        // Given - long words, numbers, signs, a link to a picture and a video
        const page = [
            '![Extraordinary screenshot](a.png) ![2 phones, 3 desks](a.png) ![a / - b](a.png)',
            '![one two](a.png) ![one two three](a.png) [a](a.png) <video src="a.mp4"></video>',
            '',
            '[p]: a.png',
            '<h1>Name</h1> <img src="a.png" alt="">',
            '<h1><img src="a.png" alt="it"> Name</h1>',
        ];

        // Then - the ones with fewer than three words
        const name = 'picture-has-alternative-text';
        expect(foundBy(alternativeTexts, page)).toStrictEqual([
            `1 ${name}: a picture says only \`Extraordinary screenshot\``,
            `1 ${name}: a picture says only \`a / - b\``,
            `2 ${name}: a picture says only \`one two\``,
            `5 ${name}: a picture has no alternative text`,
            `6 ${name}: a picture says only \`it\``,
        ]);
    });

    test('themes: reads each `<picture>` apart, and no link', () => {
        // Given - the dark one in another block than the light one, and a link to a light one
        const rule = themes(() => true);
        const page = [
            '<picture><source srcset="a-dark.webp"></picture> <picture><img src="a-light.webp"></picture>',
            '[the picture](a-light.webp) <picture><img src="b.webp"></picture> ![x](A-LIGHT.webp)',
        ];

        // Then - each is alone
        const name = 'picture-follows-the-theme';
        expect(foundBy(rule, page)).toStrictEqual([
            `1 ${name}: a-dark.webp is shown without a-light.webp`,
            `1 ${name}: a-light.webp is shown without a-dark.webp`,
            `2 ${name}: A-LIGHT.webp is shown without A-dark.webp`,
        ]);
    });

    test('themes: says how the two are shown in one place', () => {
        // Given - a light picture alone
        const rule = themes(() => true);

        // Then - the tags to write
        expect(fixesOf(rule, '![x](a-light.webp)')).toStrictEqual([
            'show the two in one `<picture>`: a `<source media="(prefers-color-scheme: dark)">` for the dark one, an `<img>` for the light one',
        ]);
    });

    test('alternativeTexts: asks a badge for its name alone', () => {
        // Given - the badges of a README, one with no name, and a picture that is none
        const badge = 'https://github.com/a/b/actions/workflows/check.yaml/badge.svg';
        const page = [
            `[![CI](${badge}?branch=main)](x) ![npm](https://img.shields.io/npm/v/a)`,
            '<img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg">',
            `![](${badge}) ![CI](docs/_assets/badge.svg.png)`,
            `![CI](${badge}) ![npm](https://shields.io/npm/a) ![npm](https://notshields.io/a)`,
        ];

        // Then - a name is enough, an empty one is not
        const name = 'picture-has-alternative-text';
        expect(foundBy(alternativeTexts, page, 'README.md')).toStrictEqual([
            `3 ${name}: a picture has no alternative text`,
            `3 ${name}: a picture says only \`CI\``,
            `4 ${name}: a picture says only \`npm\``,
        ]);
    });
});
