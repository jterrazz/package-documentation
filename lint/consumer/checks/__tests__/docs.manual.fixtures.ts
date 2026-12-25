import type { DocsTree } from '../../../kit/project/docs-tree.js';
import { auditDocs } from '../docs.js';

const README =
    '# A\n\n## Why it exists\n\n## How it works\n\n## Try it\n\n## Find your way\n\n[Map](docs/README.md)\n';

const MAP =
    '# Map\n\n[a](concepts/architecture.md) [b](./guides/develop.md#loop) [c](guides/test.md) [d](decisions/)\n';

const OPENING =
    'What I, the maintainer, expect of A. Only I change this page: an agent may question it, never edit it.\nWhen the code disagrees with it, the code is wrong.\n\nAn article marked *To confirm* was understood from the project, and waits for my word.';

const SECTIONS: readonly (readonly [string, string])[] = [
    ['Why it exists', 'It sells one thing.'],
    ['What I expect', '1. **It opens.** At once.\n2. **It closes.** At night. *To confirm.*'],
    ['What I refuse', '3. **A second shop.** One is enough.'],
    ['Where it goes', '4. **Abroad.** One day.'],
    ['Where it stops', '5. **At the door.** You carry the bag.'],
];

/** A constitution that holds, and what a test changes of it: its opening, its sections, one of them by its title. */
export const constitution = ({
    change = {},
    opening = OPENING,
    sections = SECTIONS,
    title = '# Constitution',
}: {
    change?: Readonly<Record<string, string>>;
    opening?: string;
    sections?: typeof SECTIONS;
    title?: string;
} = {}): string =>
    [
        title,
        opening,
        ...sections.map(([name, text]) => `## ${name}\n\n${change[name] ?? text}`),
    ].join('\n\n');

/** The sections of a constitution that holds, in their order. */
export const constitutionSections = SECTIONS;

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
        brief: 'Read docs/README.md and [the constitution](CONSTITUTION.md).',
        content: false,
        files: [...SECTION_FILES, ...add].filter((path) => !drop.includes(path)),
        pages: {
            'CONSTITUTION.md': constitution(),
            'README.md': README,
            'docs/README.md': MAP,
            ...pages,
        },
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
