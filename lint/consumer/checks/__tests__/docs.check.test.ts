import { describe, expect, test } from 'vitest';

import { checkNamed } from '../docs.check.js';

describe('docs.check', () => {
    test('checkNamed: refuses a rule the catalogue does not hold, since it would have no reason to give', () => {
        // Given - a name with no row
        // Then - it says where the row is missing
        expect(() => checkNamed('no-such-rule')).toThrow(
            new Error('lint/consumer/catalogue/manifest.json holds no rule named no-such-rule'),
        );
    });
});
