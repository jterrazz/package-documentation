import { posix } from 'node:path';

import type { DocsTree } from '../../kit/project/docs-tree.js';
import type { Report } from './docs.report.js';

const FOLDER = 'docs/decisions/';

const RECORD_NAME = /^\d{3}-[a-z\d]+(?:-[a-z\d]+)*\.md$/u;

const HEADING = /^# ADR-(?<number>\d{3}): \S/u;

const STATUS = /^\*\*Status:\*\*\s*(?<status>.+?)\s*$/mu;

const STATUSES: ReadonlySet<string> = new Set(['Accepted', 'Deprecated', 'Proposed']);

const REPLACED = /^Superseded by \[ADR-\d{3}\]\((?<file>[^)#]+)\)$/u;

// invariant: a sentence that says more, "Supersedes the peer of ADR-008; the rest stands", replaces a part, and leaves the older record in force.
const REPLACES = /^Supersedes \[ADR-\d{3}\]\((?<file>[^)#]+)\)\.?\s*$/gmu;

type Record = { name: string; number: string; path: string; status: string; text: string };

function recordsOf({ files, pages }: DocsTree): Record[] {
    return files
        .filter((path) => path.startsWith(FOLDER) && !path.endsWith('/'))
        .map((path) => ({ name: path.slice(FOLDER.length), path }))
        .filter(({ name }) => /^\d{3}-/u.test(name))
        .map(({ name, path }) => {
            const text = pages[path] ?? '';
            const status = STATUS.exec(text)?.groups?.status ?? '';

            return { name, number: name.slice(0, 3), path, status, text };
        });
}

function auditNumbers(report: Report, records: readonly Record[]): void {
    const numbers = [...new Set(records.map(({ number }) => number))].toSorted();
    if (!numbers.every((number, index) => Number(number) === index + 1)) {
        report(
            'decisions-numbered-contiguously',
            { path: FOLDER },
            {
                fix: 'number them from 001 with no gap; a record that moves here takes the next number',
                found: `the records run ${numbers.join(', ')}`,
            },
        );
    }
    for (const [index, { name, number, path }] of records.entries()) {
        const first = records.slice(0, index).find((record) => record.number === number);
        if (first !== undefined) {
            report(
                'decision-number-unique',
                { path },
                {
                    fix: 'give the later one the next free number',
                    found: `ADR-${number} is claimed by ${first.name} and ${name}`,
                },
            );
        }
    }
}

function auditRecord(report: Report, { number, path, status, text }: Record): void {
    const opening = text.split('\n')[0] ?? '';
    if (HEADING.exec(opening)?.groups?.number !== number) {
        report(
            'decision-heading-carries-its-number',
            { line: 1, path },
            {
                fix: `open it on \`# ADR-${number}: Title\``,
                found:
                    opening === ''
                        ? 'the record opens on an empty line'
                        : `it opens on \`${opening}\``,
            },
        );
    }
    if (!STATUSES.has(status) && !REPLACED.test(status)) {
        report(
            'decision-status-known',
            { path },
            {
                fix: 'write `**Status:** Proposed`, `Accepted`, `Deprecated` or `Superseded by [ADR-NNN](file.md)`',
                found:
                    status === '' ? 'the record states no status' : `its status is \`${status}\``,
            },
        );
    }
}

function auditReplacement(report: Report, record: Record, records: readonly Record[]): void {
    const at = (file: string): Record | undefined =>
        records.find(({ path }) => path === posix.join(FOLDER, file));
    const NAME = 'decision-replacement-is-mutual';

    const successorFile = REPLACED.exec(record.status)?.groups?.file;
    if (successorFile !== undefined) {
        const successor = at(successorFile);
        // invariant: a status that names no record is the dead link another rule reports.
        if (successor !== undefined && !successor.text.includes(record.name)) {
            report(
                NAME,
                { path: successor.path },
                {
                    fix: `write \`Supersedes [ADR-${record.number}](${record.name}).\` under its date`,
                    found: `it replaces ADR-${record.number}, which says so, and never names it`,
                },
            );
        }
    }
    if (record.status !== 'Accepted') {
        return;
    }
    for (const { groups } of record.text.matchAll(REPLACES)) {
        const replaced = at(groups?.file ?? '');
        if (replaced !== undefined && !replaced.status.startsWith('Superseded by')) {
            report(
                NAME,
                { path: replaced.path },
                {
                    fix: `set its status to \`Superseded by [ADR-${record.number}](${record.name})\``,
                    found: `ADR-${record.number} replaces it, and its status is still \`${replaced.status}\``,
                },
            );
        }
    }
}

export function auditDecisions(report: Report, tree: DocsTree): void {
    if (!tree.files.includes(FOLDER)) {
        return;
    }
    for (const path of tree.files) {
        const name = path.slice(FOLDER.length);
        const isEntry = path.startsWith(FOLDER) && !path.endsWith('/');
        if (isEntry && !['_template.md', 'README.md'].includes(name) && !RECORD_NAME.test(name)) {
            report(
                'decision-named-by-number-and-subject',
                { path },
                {
                    fix: 'rename it with its number and its subject',
                    found: `${path} is not NNN-kebab-case.md`,
                },
            );
        }
    }

    const records = recordsOf(tree);
    for (const record of records) {
        auditRecord(report, record);
        auditReplacement(report, record, records);
    }
    auditNumbers(report, records);

    if (tree.files.includes(`${FOLDER}README.md`)) {
        report(
            'decision-listed-in-the-map',
            { path: `${FOLDER}README.md` },
            {
                fix: 'delete it, and link decisions/ from the map: the records list themselves',
                found: 'the decisions folder keeps an index of its own',
            },
        );
    }
    if (!tree.files.includes(`${FOLDER}_template.md`)) {
        report(
            'decision-template-present',
            { path: `${FOLDER}_template.md` },
            {
                fix: 'copy the decision template of @jterrazz/documentation there',
                found: `${FOLDER}_template.md is missing`,
            },
        );
    }
}
