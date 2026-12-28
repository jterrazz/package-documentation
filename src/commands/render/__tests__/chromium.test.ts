import process from 'node:process';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { launched } from '../chromium.js';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('chromium', () => {
    test.each([
        { chromium: null },
        { chromium: Object.assign(() => undefined, { launch: () => undefined }) },
        { chromium: { launch: 'missing' } },
    ])('requires a driver object with a callable launch method', async ({ chromium }) => {
        // Given - a module which cannot provide a Chromium driver
        const load = async () => ({ chromium });
        const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

        // When - the renderer asks for a browser
        const browser = await launched(load);

        // Then - it explains both installation steps
        expect(browser).toBeNull();
        const text = stderr.mock.calls.map(([line]) => line).join('');
        expect(text).toContain('playwright is not installed');
        expect(text).toContain('only a browser knows what a page looks like');
        expect(text).toContain(
            'npm install --save-dev playwright && npx playwright install chromium',
        );
    });

    test('explains how to install an absent peer', async () => {
        // Given - the optional browser driver is absent
        const load = vi
            .fn<(name: string) => Promise<unknown>>()
            .mockRejectedValue(new Error('Missing module'));
        const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

        // When - the renderer asks for a browser
        const browser = await launched(load);

        // Then - the name and the remedy refer to the same package
        expect(load.mock.calls).toStrictEqual([['playwright']]);
        expect(browser).toBeNull();
        expect(stderr.mock.calls[0]?.[0]).toContain('playwright is not installed');
    });

    test('reports only the first line of a browser startup failure', async () => {
        // Given - the package loads but the browser does not
        const launch = vi
            .fn<() => Promise<never>>()
            .mockRejectedValue(new Error('No executable\nlocal path'));
        const load = async () => ({ chromium: { launch } });
        const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

        // When - the renderer asks for a browser
        const browser = await launched(load);

        // Then - the message distinguishes an absent browser from an absent module
        expect({ browser, launches: launch.mock.calls }).toStrictEqual({
            browser: null,
            launches: [[{ headless: true }]],
        });
        const text = stderr.mock.calls.map(([line]) => line).join('');
        expect(text).toContain('chromium did not start: No executable');
        expect(text).toContain('npx playwright install chromium');
        expect(text).toContain('playwright drives a browser that is installed apart from it');
        expect(text).not.toContain('local path');
    });
});
