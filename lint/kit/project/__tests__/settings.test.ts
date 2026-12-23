import { describe, expect, test } from 'vitest';

import { settingsIn } from '../settings.js';

describe('settings', () => {
    test('settingsIn: reads what a repository wrote, and nothing it did not mean', () => {
        // Given - a whole section, an absent one and one of the wrong shape
        const sections = [
            { pages: ['home/**', 3], public: true, words: { a: 'b', c: 3 } },
            undefined,
            { public: 'yes', pages: 'home/**', words: ['a'] },
            null,
        ].map((section) => settingsIn(section));

        // Then - a boolean and words, whatever was given
        expect(sections).toStrictEqual([
            { isPublic: true, pages: ['home/**'], words: { a: 'b' } },
            { isPublic: false, pages: [], words: {} },
            { isPublic: false, pages: [], words: {} },
            { isPublic: false, pages: [], words: {} },
        ]);
    });
});
