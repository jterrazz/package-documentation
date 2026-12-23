import { describe, expect, test } from 'vitest';

import { localTarget } from '../links.js';

describe('links', () => {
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
