// invariant: nothing here reads the filesystem, so a clone nobody installed into is judged the same.
import type { DocsTree } from '../../kit/project/docs-tree.js';
import { climbsOut, pathFrom } from '../../kit/project/links.js';
import { linkedFrom } from '../../kit/project/page.js';
import { checkNamed } from './docs.check.js';
import { auditDecisions } from './docs.decisions.js';
import { auditPages, pagesOf, SECTIONS } from './docs.pages.js';
import { auditReadme } from './docs.readme.js';
import type { Report } from './docs.report.js';

/** One broken rule of the manual, naming the path it is about and the four-part message the gate prints. */
export type DocsViolation = {
    readonly message: string;
    readonly path: string;
    readonly rule: string;
};

const FOLDERS: readonly string[] = [...SECTIONS, 'decisions/', '_assets/'];

const MAP = 'docs/README.md';

const isSectionPage = (path: string): boolean =>
    SECTIONS.some((section) => path.startsWith(section));

function auditMap(report: Report, { files, pages }: DocsTree): void {
    const map = pages[MAP];
    if (map === undefined) {
        report(
            'map-present',
            { path: MAP },
            {
                fix: `write ${MAP}: one line per page, under a heading per kind of reader`,
                found: `${MAP} is missing`,
            },
        );

        return;
    }

    const linked = linkedFrom(MAP, map)
        .map((target) => pathFrom(MAP, target))
        .filter((target) => target.startsWith('docs/'))
        .map((target) => target.slice('docs/'.length));
    const rows = [...new Set(linked.filter(isSectionPage))].filter((row) => row.endsWith('.md'));
    const held = pagesOf(files)
        .filter(({ name }) => !name.includes('/'))
        .map(({ path }) => path.slice('docs/'.length));
    for (const row of rows.filter((path) => !held.includes(path))) {
        report(
            'map-matches-pages',
            { path: MAP },
            {
                fix: 'remove the row, or write the page',
                found: `the map links ${row}, which has no file`,
            },
        );
    }
    for (const page of held.filter((path) => !rows.includes(path))) {
        report(
            'map-matches-pages',
            { path: MAP },
            {
                fix: `add a row that links ${page} and says what the reader finds there`,
                found: `the map does not link ${page}`,
            },
        );
    }
}

function auditFolder(report: Report, files: readonly string[]): void {
    for (const path of files.filter((entry) => /^docs\/[^/]+\/?$/u.test(entry))) {
        const name = path.slice('docs/'.length);
        if (name.endsWith('/') && !FOLDERS.includes(name)) {
            report(
                'no-unknown-subfolder',
                { path },
                {
                    fix: 'move each page to the section of the reader who needs it, and each picture to docs/_assets/',
                    found: `${path} is none of ${FOLDERS.join(', ')}`,
                },
            );
        } else if (!name.endsWith('/') && name !== 'README.md') {
            report(
                'no-loose-file',
                { path },
                {
                    fix: 'move it under start/, guides/, concepts/ or reference/, or under _assets/ when a page shows it',
                    found: `${path} sits outside the sections`,
                },
            );
        }
    }
}

function auditBrief(report: Report, { brief, secondBrief }: DocsTree): void {
    if (brief?.includes(MAP) !== true) {
        report(
            'brief-routes-to-the-map',
            { path: 'CLAUDE.md' },
            {
                fix: `name ${MAP} in CLAUDE.md, as the place where the rest is written`,
                found: brief === null ? 'CLAUDE.md is missing' : `CLAUDE.md does not name ${MAP}`,
            },
        );
    }
    if (secondBrief) {
        report(
            'no-agents-brief',
            { path: 'AGENTS.md' },
            {
                fix: 'keep one text: merge the two in CLAUDE.md, and make AGENTS.md a symlink to it or delete it',
                found: 'AGENTS.md is a second brief beside CLAUDE.md',
            },
        );
    }
}

function auditReach(report: Report, { pages, files, rooted }: DocsTree): void {
    // invariant: the manual inventory can prove only the paths it lists.
    const known = new Set(rooted ?? [...files, ...Object.keys(pages)]);
    for (const [path, text] of Object.entries(pages).filter(([page]) => page !== 'README.md')) {
        const reaching = linkedFrom(path, text).filter((target) => {
            if (climbsOut(path, target)) {
                return true;
            }
            if (!target.startsWith('/')) {
                return false;
            }
            const local = pathFrom(path, target);
            return !(known.has(local) || known.has(`${local}/`));
        });
        for (const target of new Set(reaching)) {
            report(
                'no-cross-repository-link',
                { path },
                {
                    fix: 'link the page by its full https address',
                    found: `${path} links ${target}, outside this repository`,
                },
            );
        }
    }
}

/** What breaks the shape of a manual, in four-part messages. An empty array is a manual that holds. */
export function auditDocs(tree: DocsTree): readonly DocsViolation[] {
    const violations: DocsViolation[] = [];
    const report: Report = (name, at, teaching) => {
        violations.push(checkNamed(name).finding(at, teaching));
    };

    if (!tree.files.includes('docs/')) {
        // invariant: what holds no code may be explained whole by its README, which then answers alone.
        if (tree.content) {
            auditReadme(report, tree);

            return violations;
        }
        // invariant: code with no `docs/` gets exactly one violation: every other rule would restate the absence.
        report(
            'manual-present',
            { path: 'docs/' },
            {
                fix: 'copy the page templates of @jterrazz/documentation into docs/, starting with the map',
                found: 'docs/ is missing',
            },
        );

        return violations;
    }

    auditMap(report, tree);
    auditPages(report, tree);
    auditFolder(report, tree.files);
    auditDecisions(report, tree);
    auditBrief(report, tree);
    auditReach(report, tree);
    auditReadme(report, tree);

    return violations;
}
