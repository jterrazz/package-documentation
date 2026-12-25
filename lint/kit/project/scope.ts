import { basename, matchesGlob } from 'node:path';

import { CONSTITUTION } from './page.js';

// invariant: a README, the manual, the constitution, the brief an agent opens on and the skills it follows are how a repository explains itself; any other Markdown is its product (an article, a site's page) or its notes.
const isOpening = (path: string): boolean =>
    ['AGENTS.md', 'CLAUDE.md', 'README.md'].includes(basename(path));

const SKILL = /(?:^|\/)skills\/[^/]+\//u;

const SET_ASIDE = /(?:^|\/)(?:_[^/]*|vendor)\//u;

const ASSETS = 'docs/_assets/';

const isDocumentation = (path: string): boolean =>
    path === CONSTITUTION ||
    path.startsWith(ASSETS) ||
    ((path.startsWith('docs/') || isOpening(path) || SKILL.test(path)) && !SET_ASIDE.test(path));

const isAdded = (path: string, globs: readonly string[]): boolean =>
    globs.some(
        (glob) => matchesGlob(path, glob) && (SET_ASIDE.test(glob) || !SET_ASIDE.test(path)),
    );

/** The pages the rules read: what a repository documents itself with, and what `globs` add; a folder set aside (`_drafts/`, `vendor/`) only when a glob names it. */
export const pagesIn = (paths: readonly string[], globs: readonly string[]): string[] =>
    paths.filter((path) => path.endsWith('.md') && (isDocumentation(path) || isAdded(path, globs)));
