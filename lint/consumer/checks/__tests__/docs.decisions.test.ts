import { describe, expect, test } from 'vitest';

import { brokenIn, foundIn, manual, withRecords } from './docs.manual.fixtures.js';

const record = (number: string, status = 'Accepted', body = ''): string =>
    `# ADR-${number}: A call\n\n**Status:** ${status}\n${body}`;

describe('docs.decisions', () => {
    test('auditDecisions: says nothing of records that hold, in any status', () => {
        // Given - the four statuses, a replacement named from both sides, and one of a part only
        const tree = withRecords({
            '001-a.md': record('001', 'Superseded by [ADR-002](002-b.md)'),
            '002-b.md': record('002', 'Accepted', '\nSupersedes [ADR-001](001-a.md).\n'),
            '003-c.md': record('003', 'Proposed', '\nSupersedes [ADR-002](002-b.md).\n'),
            '004-d.md': record('004', 'Deprecated'),
            '005-e.md': record(
                '005',
                'Accepted',
                '\nSupersedes the lock of [ADR-002](002-b.md).\n',
            ),
        });

        // Then - nothing: a proposal replaces nothing yet
        expect(foundIn(tree)).toStrictEqual([]);
    });

    test('auditDecisions: asks a replaced record and its successor to name each other', () => {
        // Given - a successor that forgets, and a record that does not know it was replaced
        const tree = withRecords({
            '001-a.md': record('001', 'Superseded by [ADR-002](002-b.md)'),
            '002-b.md': record('002'),
            '003-c.md': record('003', 'Accepted', '\nSupersedes [ADR-002](002-b.md).\n'),
        });

        // Then - both ways, at the record to correct
        expect(brokenIn(tree)).toStrictEqual([
            'docs/decision-replacement-is-mutual docs/decisions/002-b.md',
            'docs/decision-replacement-is-mutual docs/decisions/002-b.md',
        ]);
        expect(foundIn(tree)).toStrictEqual([
            'decision-replacement-is-mutual: it replaces ADR-001, which says so, and never names it',
            'decision-replacement-is-mutual: ADR-003 replaces it, and its status is still `Accepted`',
        ]);
    });

    test('auditDecisions: holds a record to its name, its heading and its status', () => {
        // Given - a name with no number, a heading of another number, an empty one and three wrong statuses
        const tree = withRecords({
            '001-a.md': record('002'),
            '002-b.md': '',
            '003-c.md': record('003', 'Draft'),
            '004-d.md': record('004', 'Superseded by ADR-001'),
            'first-call.md': '',
        });

        // Then - each says what it read
        expect(foundIn(tree)).toStrictEqual([
            'decision-named-by-number-and-subject: docs/decisions/first-call.md is not NNN-kebab-case.md',
            'decision-heading-carries-its-number: it opens on `# ADR-002: A call`',
            'decision-heading-carries-its-number: the record opens on an empty line',
            'decision-status-known: the record states no status',
            'decision-status-known: its status is `Draft`',
            'decision-status-known: its status is `Superseded by ADR-001`',
        ]);
    });

    test('auditDecisions: numbers them once each, from 001, with no gap', () => {
        // Given - a gap, then one number claimed twice
        const trees = [
            withRecords({ '001-a.md': record('001'), '003-c.md': record('003') }),
            withRecords({ '001-a.md': record('001'), '001-b.md': record('001') }),
        ];

        // Then - the run, and the two names
        expect(trees.map((tree) => foundIn(tree))).toStrictEqual([
            ['decisions-numbered-contiguously: the records run 001, 003'],
            ['decision-number-unique: ADR-001 is claimed by 001-a.md and 001-b.md'],
        ]);
    });

    test('auditDecisions: asks the folder for its template, and refuses an index', () => {
        // Given - a folder holding an index alone
        const tree = manual({ add: ['docs/decisions/', 'docs/decisions/README.md'] });

        // Then - both
        expect(brokenIn(tree)).toStrictEqual([
            'docs/decision-listed-in-the-map docs/decisions/README.md',
            'docs/decision-template-present docs/decisions/_template.md',
        ]);
    });

    test('auditDecisions: reads only the files of the folder, whatever else is named with a number', () => {
        // Given - a numbered page and a numbered folder that are no record
        const tree = manual({
            add: [
                'docs/_assets/',
                'docs/_assets/002-shot.webp',
                'docs/decisions/',
                'docs/decisions/001-a.md',
                'docs/decisions/002-more/',
                'docs/decisions/_template.md',
            ],
            pages: { 'docs/decisions/001-a.md': record('001') },
        });

        // Then - nothing to number but the record
        expect(foundIn(tree)).toStrictEqual([]);
    });

    test('auditDecisions: names a file whose number is not at its start, once', () => {
        // Given - a number in the middle
        const tree = withRecords({ '001-a.md': record('001'), 'call-002-b.md': '' });

        // Then - its name alone is wrong
        expect(foundIn(tree)).toStrictEqual([
            'decision-named-by-number-and-subject: docs/decisions/call-002-b.md is not NNN-kebab-case.md',
        ]);
    });
});
