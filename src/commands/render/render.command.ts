import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';

import { manualAt } from '../../../lint/kit/project/manual.js';
import { isReaderPage } from '../../../lint/kit/project/page.js';
import { refused } from '../refused.js';
import { SCREENS, seenOn } from './browser.js';
import { launched } from './chromium.js';
import type { Browser } from './chromium.js';
import { documentOf } from './html.js';
import { isFailure, reportOf } from './report.js';
import type { Shown } from './report.js';

const OUTPUT = '.artifacts/documentation';

// value: each page holds two tabs for a second; four at once keep a manual of forty pages under twenty seconds.
const AT_ONCE = 4;

function pagesOf(root: string): string[] {
    const { stdout } = spawnSync(
        'git',
        ['ls-files', '--cached', '--others', '--exclude-standard', 'README.md', 'docs/*.md'],
        { cwd: root, encoding: 'utf8' },
    );

    return stdout.split('\n').filter((path) => path !== '' && isReaderPage(path));
}

function textOf(root: string, page: string): null | string {
    try {
        return page.endsWith('.md') ? readFileSync(join(root, page), 'utf8') : null;
    } catch {
        return null;
    }
}

async function shown(browser: Browser, root: string, page: string): Promise<Shown> {
    const name = page.replace(/\.md$/u, '').replaceAll('/', '-');
    const source = join(root, page);
    const file = join(root, OUTPUT, `${name}.html`);
    const markdown = textOf(root, page) ?? '';
    writeFileSync(file, documentOf(markdown, dirname(source)));
    const screens = await Promise.all(
        SCREENS.map(async (screen) => ({
            name: screen.name,
            seen: await seenOn(browser, screen, {
                file,
                picture: join(root, OUTPUT, `${name}-${screen.name}.png`),
            }),
        })),
    );

    return { page, screens };
}

async function everyPage(
    browser: Browser,
    root: string,
    pages: readonly string[],
): Promise<Shown[]> {
    const queue = [...pages];
    const seen: Shown[] = [];
    const take = async (): Promise<void> => {
        for (let page = queue.shift(); page !== undefined; page = queue.shift()) {
            seen.push(await shown(browser, root, page));
        }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, take));

    return seen.toSorted((left, right) => pages.indexOf(left.page) - pages.indexOf(right.page));
}

/** Shows the pages on each screen, saves the pictures, and prints what a reader would not see. */
export async function render(root: string, named: readonly string[]): Promise<number> {
    const pages = named.length === 0 ? pagesOf(root) : named;
    const unreadable = pages.find((page) => textOf(root, page) === null);
    if (pages.length === 0 || unreadable !== undefined) {
        return refused({
            fix: 'name Markdown pages from the root of the repository, such as README.md',
            found:
                unreadable === undefined
                    ? 'this folder holds no README.md and no docs/ page that git knows'
                    : `${unreadable} is not a Markdown page of this folder`,
            read: manualAt('guides/render-pages.md#render-everything'),
            why: 'a run that shows nothing would look like one where everything is fine',
        });
    }
    const browser = await launched();
    if (browser === null) {
        return 1;
    }
    mkdirSync(join(root, OUTPUT), { recursive: true });
    try {
        const seen = await everyPage(browser, root, pages);
        const lines = seen.flatMap((one) => reportOf(one));
        const summary = `${String(pages.length)} page(s) shown on a phone and a desk, saved in ${OUTPUT}/`;
        process.stdout.write([...lines, summary, ''].join('\n'));

        return lines.some((line) => isFailure(line)) ? 1 : 0;
    } finally {
        await browser.close();
    }
}
