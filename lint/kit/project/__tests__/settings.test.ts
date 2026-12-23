import { describe, expect, test } from 'vitest';

import { settingsIn } from '../settings.js';

describe('settings', () => {
    test('settingsIn: reads what a repository wrote, and nothing it did not mean', () => {
        // Given - a whole section, an absent one and one of the wrong shape
        const sections = [
            { public: true, words: { a: 'b', c: 3 } },
            undefined,
            { public: 'yes', words: ['a'] },
            null,
        ].map((section) => settingsIn(section));

        // Then - a boolean and words, whatever was given
        expect(sections).toStrictEqual([
            { isPublic: true, words: { a: 'b' } },
            { isPublic: false, words: {} },
            { isPublic: false, words: {} },
            { isPublic: false, words: {} },
        ]);
    });
});
