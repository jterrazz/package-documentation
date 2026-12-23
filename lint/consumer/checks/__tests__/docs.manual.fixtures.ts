import type { DocsTree } from '../../../kit/project/docs-tree.js';
import { auditDocs } from '../docs.js';

const README =
    '# A\n\n## Why it exists\n\n## How it works\n\n## Try it\n\n## Find your way\n\n[Map](docs/README.md)\n';

const MAP =
    '# Map\n\n[a](concepts/architecture.md) [b](./guides/develop.md#loop) [c](guides/test.md) [d](decisions/)\n';

const SECTION_FILES = [
    'docs/',
    'docs/README.md',
    'docs/concepts/',
    'docs/concepts/architecture.md',
    'docs/guides/',
    'docs/guides/develop.md',
    'docs/guides/test.md',
];

/** A manual nothing is wrong with, and what a test changes of it: paths added, paths removed, texts. */
export function manual({
    add = [],
    drop = [],
    pages = {},
    ...rest
}: Partial<Omit<DocsTree, 'files' | 'pages'>> & {
    add?: readonly string[];
    drop?: readonly string[];
    pages?: Record<string, string>;
} = {}): DocsTree {
    return {
        brief: 'Read docs/README.md.',
        content: false,
        files: [...SECTION_FILES, ...add].filter((path) => !drop.includes(path)),
        pages: { 'README.md': README, 'docs/README.md': MAP, ...pages },
        secondBrief: false,
        ships: { dockerfile: false, infrastructure: false, publishable: false },
        ...rest,
    };
}

/** A manual holding these decision records, each by its file name, beside the template. */
export const withRecords = (records: Record<string, string>): DocsTree =>
    manual({
        add: [
            'docs/decisions/',
            'docs/decisions/_template.md',
            ...Object.keys(records).map((name) => `docs/decisions/${name}`),
        ],
        pages: Object.fromEntries(
            Object.entries(records).map(([name, text]) => [`docs/decisions/${name}`, text]),
        ),
    });

/** What breaks a manual, each as `rule path`. */
export const brokenIn = (tree: DocsTree): string[] =>
    auditDocs(tree).map(({ path, rule }) => `${rule} ${path}`);

/** What was found in a manual, each as `rule: found`, without the reason nor the fix. */
export const foundIn = (tree: DocsTree): string[] =>
    auditDocs(tree).map(
        ({ message, rule }) =>
            `${rule.replace('docs/', '')}: ${message.split(' · ')[0]?.replace('found: ', '') ?? ''}`,
    );
