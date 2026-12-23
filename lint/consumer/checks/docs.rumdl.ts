import type { Finding } from '@jterrazz/typescript/rules';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, posix } from 'node:path';
import process from 'node:process';

import { checkNamed } from './docs.check.js';

export type Warning = {
    column: number;
    file: string;
    fixable: boolean;
    line: number;
    message: string;
    rule: string;
};

type Taught = { fix: string; name: string };

const WELL_FORMED = 'page-is-well-formed';

const TITLE: Taught = {
    fix: 'keep one `#`, at the top, and go down one level at a time',
    name: 'page-has-one-title',
};

const TAUGHT: Readonly<Record<string, Taught>> = {
    MD001: TITLE,
    MD025: TITLE,
    MD040: {
        fix: 'name the language after the backticks, `text` for an output or a schema',
        name: 'fence-names-its-language',
    },
    MD041: TITLE,
    MD051: {
        fix: 'copy the anchor from the heading it names, or link the page alone',
        name: 'link-anchor-resolves',
    },
    MD057: { fix: 'correct the path, or remove the link', name: 'link-resolves' },
};

const LINK_TARGET = /^Relative link '(?<target>[^']+)'/u;

/** The file a dead link names, from the root of the repository, or `null` for a warning of another rule. */
export function targetOf({ file, message, rule }: Warning): null | string {
    const target = rule === 'MD057' ? LINK_TARGET.exec(message)?.groups?.target : undefined;

    return target === undefined ? null : posix.join(posix.dirname(file), target);
}

/** One warning of rumdl as a finding of the rule it proves. */
export function findingOf({ column, file, fixable, line, message, rule }: Warning): Finding {
    const { fix, name } = TAUGHT[rule] ?? {
        fix: fixable
            ? "run 'typescript fix', which repairs it"
            : `read https://rumdl.dev/${rule.toLowerCase()}/`,
        name: WELL_FORMED,
    };

    return checkNamed(name).finding(
        { column, line, path: file },
        { fix, found: name === WELL_FORMED ? `${message} (${rule})` : message },
    );
}

type Ran = { problem: null | string; warnings: Warning[] };

const isWarning = (value: unknown): value is Warning =>
    typeof value === 'object' && value !== null && 'file' in value && 'rule' in value;

function warningsOf(output: string): null | Warning[] {
    try {
        const parsed: unknown = JSON.parse(output);

        return Array.isArray(parsed) ? parsed.filter((value) => isWarning(value)) : null;
    } catch {
        return null;
    }
}

// value: MD007, MD013, MD030, MD076 and MD077 judge layout, which the formatter owns; MD033 refuses the inline HTML a README's header is written in; MD045 and MD059 are judged here, where HTML is read too.
const LEFT_OUT = 'MD007,MD013,MD030,MD033,MD045,MD059,MD076,MD077';

const SETTINGS = [
    '--no-cache',
    '--quiet',
    '--no-config',
    '--disable',
    LEFT_OUT,
    '--config',
    // outside: an agent or a skill page titles itself with a frontmatter `name:`, as Claude Code reads it.
    String.raw`MD041.front-matter-title-pattern = '^\s*(name|title)\s*[:=]'`,
];

const binary = (): string =>
    join(dirname(createRequire(import.meta.url).resolve('rumdl/package.json')), 'bin/rumdl');

function run(root: string, args: readonly string[]): { error?: Error; output: string } {
    const { error, stderr, stdout } = spawnSync(
        process.execPath,
        [binary(), 'check', ...SETTINGS, ...args],
        { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );

    return { ...(error === undefined ? {} : { error }), output: `${stdout}${stderr}` };
}

/** What rumdl says of the pages, once it repaired what it can when `fix` asks it to. */
export function rumdl(root: string, pages: readonly string[], fix: boolean): Ran {
    if (pages.length === 0) {
        return { problem: null, warnings: [] };
    }
    if (fix) {
        run(root, ['--fix', ...pages]);
    }
    const { error, output } = run(root, ['--output-format', 'json', ...pages]);
    const warnings = warningsOf(output);

    return warnings === null
        ? { problem: error?.message ?? output.trim(), warnings: [] }
        : { problem: null, warnings };
}
