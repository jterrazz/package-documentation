import { manualAt } from '../../../lint/kit/project/manual.js';
import type manifest from '../../../package.json';
import { refused } from '../refused.js';

// outside: the renderer uses only this part of the optional browser driver.
export type Page = {
    evaluate: <T>(expression: string) => Promise<T>;
    goto: (url: string, options: { waitUntil: 'load' }) => Promise<unknown>;
    route: (
        pattern: RegExp,
        handler: (route: { abort: () => Promise<void> }) => Promise<void>,
    ) => Promise<void>;
    screenshot: (options: { fullPage: boolean; path: string }) => Promise<unknown>;
};

export type Browser = {
    close: () => Promise<void>;
    newContext: (options: {
        colorScheme: 'dark' | 'light';
        deviceScaleFactor: number;
        viewport: { height: number; width: number };
    }) => Promise<{ close: () => Promise<void>; newPage: () => Promise<Page> }>;
};

type Chromium = { launch: (options: { headless: boolean }) => Promise<Browser> };

function isChromium(driver: unknown): driver is Chromium {
    return (
        typeof driver === 'object' &&
        driver !== null &&
        'launch' in driver &&
        typeof driver.launch === 'function'
    );
}

const INSTALL = manualAt('guides/render-pages.md#install-the-browser');

// outside: Playwright is a peer a repository may leave out, so it is loaded when a page is shown and never before.
type DriverLoader = (name: keyof typeof manifest.peerDependenciesMeta) => Promise<unknown>;

const importDriver: DriverLoader = async (name) => {
    const driver: unknown = await import(name);
    return driver;
};

async function loaded(load: DriverLoader): Promise<Chromium | null> {
    try {
        const peer = await load('playwright');
        if (
            typeof peer === 'object' &&
            peer !== null &&
            'chromium' in peer &&
            isChromium(peer.chromium)
        ) {
            return peer.chromium;
        }
        return null;
    } catch {
        return null;
    }
}

/** Chromium with no window, or `null` once the reason it is absent has been said. */
export async function launched(load: DriverLoader = importDriver): Promise<Browser | null> {
    const chromium = await loaded(load);
    if (chromium === null) {
        refused({
            fix: 'run `npm install --save-dev playwright && npx playwright install chromium`, then run again',
            found: 'playwright is not installed',
            read: INSTALL,
            why: 'only a browser knows what a page looks like, and it is heavy, so this package lets you choose to install one',
        });

        return null;
    }
    try {
        return await chromium.launch({ headless: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const [reason = ''] = message.split('\n');
        refused({
            fix: 'run `npx playwright install chromium`, then run again',
            found: `chromium did not start: ${reason}`,
            read: INSTALL,
            why: 'playwright drives a browser that is installed apart from it',
        });

        return null;
    }
}
