import { Buffer } from 'node:buffer';
import { describe, expect, test } from 'vitest';

import { heavyAsset, isAnimated } from '../docs.assets.js';

describe('docs.assets', () => {
    test('heavyAsset: a picture weighs 500 KB, and one that moves three times that', () => {
        // Given - a picture and a video at the limit and over it, and a file that is neither
        const weighed = [
            { animated: false, path: 'a.webp', size: 500_000 },
            { animated: false, path: 'a.webp', size: 501_000 },
            { animated: true, path: 'a.mp4', size: 1_500_000 },
            { animated: true, path: 'a.mp4', size: 1_501_000 },
            { animated: false, path: 'a.pdf', size: 9_000_000 },
        ].map((asset) => heavyAsset(asset).map(({ found, name }) => `${name}: ${found}`));

        // Then - the two that weigh too much
        expect(weighed).toStrictEqual([
            [],
            ['picture-is-light: the picture weighs 501 KB, over 500 KB'],
            [],
            ['picture-is-light: the picture weighs 1501 KB, over 1500 KB'],
            [],
        ]);
    });

    test('isAnimated: reads it from the bytes, and from the name of a video', () => {
        // Given - each format still and moving
        const frame = Buffer.from('21f904', 'hex');
        const answers = [
            isAnimated('a.mp4', Buffer.alloc(0)),
            isAnimated('a.gif', frame),
            isAnimated('a.gif', Buffer.concat([frame, frame])),
            isAnimated('a.gif', Buffer.alloc(8)),
            isAnimated('a.webp', Buffer.from('RIFF....WEBPVP8XANIM')),
            isAnimated('a.webp', Buffer.from('RIFF....WEBPVP8L')),
            isAnimated('a.png', Buffer.from('PNG acTL')),
            isAnimated('a.png', Buffer.from('PNG IDAT')),
        ];

        // Then - the four that move
        expect(answers).toStrictEqual([true, false, true, false, true, false, true, false]);
    });

    test('isAnimated: reads the format from the end of the name alone', () => {
        // Given - still pictures whose names hold another format
        const answers = [
            isAnimated('a.mp4.png', Buffer.alloc(8)),
            isAnimated('a.gif.png', Buffer.from('acTL')),
            isAnimated('a.webp.png', Buffer.from('acTL')),
            isAnimated('a.gif', Buffer.from('21f90421f9', 'hex')),
        ];

        // Then - the last extension decides
        expect(answers).toStrictEqual([false, true, true, false]);
    });

    test('heavyAsset: says how to make each lighter', () => {
        // Given - a picture and a video, both too heavy
        const fixes = [false, true].flatMap((animated) =>
            heavyAsset({ animated, path: 'a.webp', size: 9_000_000 }).map(({ fix }) => fix),
        );

        // Then - a format for one, a cut for the other
        expect(fixes).toStrictEqual([
            'save it as WebP at the width the page shows, twice that for a sharp screen',
            'cut it to the seconds that matter, or save it as an animated WebP',
        ]);
    });
});
