import { directory } from '@jterrazz/test';
import { cpSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

import { cli } from '../cli.specification.js';

const TEMPLATES = resolve(import.meta.dirname, '../../../templates');

const COPIED = [
    ['concept.md', 'docs/concepts/architecture.md'],
    ['constitution.md', 'CONSTITUTION.md'],
    ['decision.md', 'docs/decisions/_template.md'],
    ['guide.md', 'docs/guides/develop.md'],
    ['guide.md', 'docs/guides/release.md'],
    ['map.md', 'docs/README.md'],
    ['readme.md', 'README.md'],
    ['reference.md', 'docs/reference/settings.md'],
] as const;

describe('templates', () => {
    test('a repository made of the templates passes the gate', async () => {
        // Given - an empty repository, each template copied where it belongs
        // When - the pages are judged
        const result = await cli
            .fixture(directory('./__fixtures__/empty/'))
            .prepare((root: string) => {
                for (const [template, page] of COPIED) {
                    cpSync(join(TEMPLATES, template), join(root, page));
                }
            })
            .exec('check');

        // Then - nothing to correct
        expect(result.exitCode).toBe(0);
        expect(result.stdout).toMatch(`
             START  Running quality checks

             RUN  Config (one file)

            ✓ Passed ({{duration}})

             RUN  Documentation (@jterrazz/documentation)

            .studio/baseline.json › docs: nothing held
            ✓ Passed ({{duration}})
            {{any}}
             END  Finalizing quality checks

            ✓ All checks passed
        `);
    });
});
