import type { DocsTree } from '../../kit/project/docs-tree.js';
import type { Report } from './docs.report.js';

/** What sits in one of the four sections: `develop.md` of `guides/`. */
export type SectionEntry = { name: string; path: string; section: string };

export const SECTIONS: readonly string[] = ['start/', 'guides/', 'concepts/', 'reference/'];

const RELEASE = 'docs/guides/release.md';

const REQUIRED = ['docs/concepts/architecture.md', 'docs/guides/develop.md', 'docs/guides/test.md'];

const STATE_OF_WORK: ReadonlySet<string> = new Set([
    'draft',
    'exploration',
    'legacy',
    'misc',
    'notes',
    'old',
    'proposal',
    'review',
    'todo',
    'wip',
]);

const PAGE_NAME = /^(?!\d+-)[a-z\d]+(?:-[a-z\d]+)*\.md$/u;

const SHIPPING: readonly (readonly [keyof DocsTree['ships'], string])[] = [
    ['dockerfile', 'an image (a Dockerfile)'],
    ['infrastructure', 'a deployment (.infrastructure/)'],
    ['publishable', 'a package (it declares a library or a cli)'],
];

/** Every entry under the four sections, what a nested folder holds included. */
export function pagesOf(files: readonly string[]): SectionEntry[] {
    return SECTIONS.flatMap((section) => {
        const folder = `docs/${section}`;

        return files
            .filter((path) => path.startsWith(folder) && path !== folder)
            .map((path) => ({ name: path.slice(folder.length), path, section }));
    });
}

function auditNames(report: Report, pages: readonly SectionEntry[]): void {
    for (const { name, path } of pages) {
        if (!PAGE_NAME.test(name)) {
            report(
                'page-named-in-kebab-case',
                { path },
                {
                    fix: 'rename it in lowercase words joined by single hyphens, and order the pages in the map',
                    found: `${path} is not kebab-case.md`,
                },
            );
        }
        const word = name.split(/[.-]/u).find((segment) => STATE_OF_WORK.has(segment));
        if (word !== undefined) {
            report(
                'page-names-a-subject',
                { path },
                {
                    fix: 'name the subject it explains, or delete it: a choice is a decision record, the rest is in git',
                    found: `${path} names the state of a piece of work (${word})`,
                },
            );
        }
    }
}

function auditRequired(report: Report, { content, files, ships }: DocsTree): void {
    // invariant: the three pages explain a code base: how it is built, changed and proved.
    const required = content ? [] : REQUIRED;
    for (const path of required.filter((page) => !files.includes(page))) {
        report(
            'required-pages-present',
            { path },
            { fix: 'write it, and link it from the map', found: `${path} is missing` },
        );
    }
    const shipped = SHIPPING.find(([fact]) => ships[fact])?.[1];
    if (shipped !== undefined && !files.includes(RELEASE)) {
        report(
            'release-guide-present-when-shipping',
            { path: RELEASE },
            {
                fix: 'write how a release is cut and how to know it worked, and link it from the map',
                found: `${RELEASE} is missing, and this repository ships ${shipped}`,
            },
        );
    }
}

export function auditPages(report: Report, tree: DocsTree): void {
    const entries = pagesOf(tree.files);
    // invariant: what sits below a nested folder is the folder's; only the folder itself is named.
    for (const { path, section } of entries.filter(({ name }) => /^[^/]+\/$/u.test(name))) {
        report(
            'section-is-flat',
            { path },
            {
                fix: `move its pages up into docs/${section}, each named for its subject`,
                found: `${path} is a folder inside a section`,
            },
        );
    }
    auditNames(
        report,
        entries.filter(({ name }) => !name.includes('/')),
    );
    auditRequired(report, tree);
}
