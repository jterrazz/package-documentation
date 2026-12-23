import type { Page } from '../project/page.js';

/** What one rule says about one page: where, what was found and how to repair it. */
export type Judged = {
    column?: number;
    fix: string;
    found: string;
    line?: number;
    name: string;
};

/** A rule of one page: a pure function of its text. */
export type PageRule = (page: Page) => Judged[];
