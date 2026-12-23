import type { Preset } from '@jterrazz/typescript/config';
import { fileURLToPath } from 'node:url';

import STANDARD from '../../../src/standard/standard.js';
import { SECTION } from '../catalogue/rows.js';

// Stryker disable next-line LogicalOperator: the standard always states its section; the type keeps every section optional
const SETTINGS = STANDARD.docs ?? {};

/** Everything this package holds a repository to, as the one word its `studio.config.ts` lists. */
export function docsPreset(): Preset {
    return {
        baseline: [SECTION],
        checker: {
            label: 'Documentation (@jterrazz/documentation)',
            module: fileURLToPath(import.meta.resolve('#checker')),
        },
        judgesContent: true,
        name: SECTION,
        origins: [{ file: 'src/standard/standard.ts', settings: SETTINGS }],
        package: '@jterrazz/documentation',
        settings: SETTINGS,
        writableSettings: ['pages', 'public', 'words'],
    };
}
