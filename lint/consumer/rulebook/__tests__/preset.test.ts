import { describe, expect, test } from 'vitest';

import { docsPreset } from '../preset.js';

describe('preset', () => {
    test('docsPreset: names each setting a repository may write', () => {
        // Given - the preset a settings file lists
        // Then - a key outside these is refused by the toolchain, so each is here
        expect(docsPreset().writableSettings).toStrictEqual(['pages', 'public', 'words']);
    });
});
