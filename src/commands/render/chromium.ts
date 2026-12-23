import { manualAt } from '../../../lint/kit/project/manual.js';
import { refused } from '../refused.js';

// oxlint-disable-next-line jterrazz/no-test-code-in-production -- this command shows pages, and Playwright is the browser it shows them in
type Playwright = typeof import('playwright');

export type Browser = Awaited<ReturnType<Playwright['chromium']['launch']>>;

export type Page = Awaited<ReturnType<Browser['newPage']>>;

const INSTALL = manualAt('guides/render-pages.md#install-the-browser');

// outside: Playwright is a peer a repository may leave out, so it is loaded when a page is shown and never before.
async function loaded(): Promise<null | Playwright> {
    try {
        // oxlint-disable-next-line jterrazz/no-test-code-in-production -- this command shows pages, and Playwright is the browser it shows them in
        return await import('playwright');
    } catch {
        return null;
    }
}

/** Chromium with no window, or `null` once the reason it is absent has been said. */
export async function launched(): Promise<Browser | null> {
    const playwright = await loaded();
    if (playwright === null) {
        refused({
            fix: 'run `npm install --save-dev playwright && npx playwright install chromium`, then run again',
            found: 'playwright is not installed',
            read: INSTALL,
            why: 'only a browser knows what a page looks like, and it is heavy, so this package lets you choose to install one',
        });

        return null;
    }
    try {
        return await playwright.chromium.launch({ headless: true });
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
