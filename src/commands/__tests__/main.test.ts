import process from 'node:process';
import { describe, expect, test, vi } from 'vitest';

import { main } from '../main.js';

const printedBy = async (...args: string[]): Promise<[number, string, string]> => {
    const out = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const error = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    const code = await main(args);
    const printed = [out, error].map(({ mock }) => mock.calls.map(([text]) => text).join(''));
    vi.restoreAllMocks();

    return [code, printed[0]?.split('\n')[0] ?? '', printed[1] ?? ''];
};

describe('main', () => {
    test('main: prints the usage however it is asked, and when nothing is', async () => {
        // Given - each way to ask
        const ways = [[], ['--help'], ['-h'], ['help'], ['render', '-h'], ['render', '--help']];
        const answers: [number, string, string][] = [];
        for (const args of ways) {
            answers.push(await printedBy(...args));
        }

        // Then - the same page each time
        const usage = 'Usage: documentation render [<page>...]';
        expect(answers).toStrictEqual(ways.map(() => [0, usage, '']));
    });

    test('main: refuses a command it does not have, and says who judges pages', async () => {
        // Given - a word someone might try
        const answer = await printedBy('check');

        // Then - the reason, and the command to run
        expect(answer).toStrictEqual([
            1,
            '',
            'found: `documentation` has no command named check · why: it shows pages and nothing else: `typescript check` is what judges them · fix: run `documentation render` · read: https://github.com/jterrazz/package-documentation/blob/main/docs/guides/render-pages.md#render-everything\n',
        ]);
    });

    test('main: refuses a flag that `render` does not read', async () => {
        // Given - a flag another tool has
        // Then - it is named, and nothing is shown
        await expect(printedBy('render', '--watch')).resolves.toStrictEqual([
            1,
            '',
            'found: `documentation render` has no flag --watch · why: a flag it does not read would be ignored, and the run would not be the one you asked for · fix: drop --watch, and name the pages to show, or none for all of them · read: https://github.com/jterrazz/package-documentation/blob/main/docs/guides/render-pages.md#render-everything\n',
        ]);
    });

    test('main: takes a page for what it is, though a dash sits in its name', async () => {
        // Given - a page nobody wrote
        const answer = await printedBy('render', 'gone-page.md');

        // Then - the page is what is missing, never a flag
        expect(answer[2].split(' · ')[0]).toBe(
            'found: gone-page.md is not a Markdown page of this folder',
        );
    });
});
