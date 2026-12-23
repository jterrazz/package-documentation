// oxlint-disable-next-line import/no-empty-named-blocks, unicorn/require-module-specifiers -- the `docs` section the entry types is an augmentation of `@jterrazz/typescript/config`, which a program sees only when it imports the module declaring it
import type {} from './kit/project/settings.js';

export { docsPreset as docs } from './consumer/rulebook/preset.js';
export type { DocsSettings } from './kit/project/settings.js';
