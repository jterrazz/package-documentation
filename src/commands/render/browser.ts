import { pathToFileURL } from 'node:url';

import type { Browser, Page } from './chromium.js';

/** What one screen shows of a page: its width, its colours, its sharpness. */
export type Screen = { name: string; scale: number; scheme: 'dark' | 'light'; width: number };

export const SCREENS: readonly Screen[] = [
    { name: 'phone', scale: 2, scheme: 'dark', width: 390 },
    { name: 'desk', scale: 1, scheme: 'light', width: 870 },
];

export type Seen = {
    /** The pictures that did not load from this repository. */
    broken: string[];
    /** How far the whole page scrolls sideways, in pixels. */
    overflow: number;
    /** The pictures that live elsewhere, which no run loads. */
    remote: string[];
    /** The tables and blocks cut by the edge of the screen, with the pixels hidden. */
    wide: { hidden: number; kind: string; opening: string }[];
};

// invariant: this function runs in the page, so it reads nothing of this module.
// value: 60 pixels is one short word: a reader guesses it, where more hides a column or the end of a command.
const MEASURE = `(() => {
    const pictures = [...document.images];
    const isRemote = ({ currentSrc, src }) => /^https?:/u.test(currentSrc || src);
    const addressOf = (picture) => picture.getAttribute('src') ?? '';

    return {
        broken: pictures.filter((one) => !isRemote(one) && one.naturalWidth === 0).map(addressOf),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        remote: pictures.filter(isRemote).map(addressOf),
        wide: [...document.querySelectorAll('table, pre')]
            .map((block) => ({
                hidden: block.scrollWidth - block.clientWidth,
                kind: block.tagName === 'TABLE' ? 'table' : 'block',
                opening: block.innerText.trim().replaceAll(/\\s+/gu, ' ').slice(0, 40),
            }))
            .filter(({ hidden }) => hidden > 60),
    };
})()`;

// invariant: nothing leaves the machine: what a page asks the network for is refused, and reported apart from a broken picture.
async function offline(page: Page): Promise<void> {
    await page.route(/^https?:/u, async (route) => {
        await route.abort();
    });
}

/** Opens a document on one screen, saves what it shows and measures what it cuts. */
export async function seenOn(
    browser: Browser,
    screen: Screen,
    { file, picture }: { file: string; picture: string },
): Promise<Seen> {
    const context = await browser.newContext({
        colorScheme: screen.scheme,
        deviceScaleFactor: screen.scale,
        viewport: { height: 900, width: screen.width },
    });
    try {
        const page = await context.newPage();
        await offline(page);
        await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
        const seen = await page.evaluate<Seen>(MEASURE);
        await page.screenshot({ fullPage: true, path: picture });

        return seen;
    } finally {
        await context.close();
    }
}
