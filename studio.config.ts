import { test } from '@jterrazz/test/config';
import { defineConfig, ownPresets } from '@jterrazz/typescript/config';

export default defineConfig({
    docs: { public: true },
    kind: 'library',
    platform: 'node',
    presets: [test(), ...ownPresets(import.meta.url, { './dist/config.js': 'docs' })],
    typescript: {
        roots: {
            templates: {
                reason: 'the page templates a repository copies, each a page of its own rather than one of this manual',
                verbatim: true,
            },
        },
    },
});
