import { describe, expect, test } from 'vitest';

import type { Seen } from '../browser.js';
import { isFailure, reportOf } from '../report.js';

const seen = (over: Partial<Seen> = {}): Seen => ({
    broken: [],
    overflow: 0,
    remote: [],
    wide: [],
    ...over,
});

describe('report', () => {
    test('reportOf: says once what both screens saw, and what the phone alone cuts', () => {
        // Given - a broken and a remote picture on both screens, a table cut on each, a page too wide for one
        const pictures = { broken: ['a.png'], remote: ['https://x.example/b.svg'] };
        const wide = [{ hidden: 90, kind: 'table', opening: 'Step Command' }];
        const lines = reportOf({
            page: 'a.md',
            screens: [
                { name: 'desk', seen: seen(pictures) },
                { name: 'phone', seen: seen({ ...pictures, overflow: 12, wide }) },
            ],
        });

        // Then - one line each, and the first two fail the run
        expect(lines.map((line) => [isFailure(line), line])).toStrictEqual([
            [true, 'broken  a.md  a.png'],
            [true, 'spills  a.md  12 px wider than the phone'],
            [false, 'cut     a.md  90 px of a table: Step Command'],
            [false, 'remote  a.md  https://x.example/b.svg'],
        ]);
        expect(isFailure('cut     broken  a.md')).toBe(false);
    });

    test('reportOf: says nothing of a page that shows whole', () => {
        // Given - two clean screens
        const screens = ['phone', 'desk'].map((name) => ({ name, seen: seen() }));

        // Then - no line
        expect(reportOf({ page: 'a.md', screens })).toStrictEqual([]);
    });
});
