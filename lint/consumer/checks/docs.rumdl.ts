import type { Finding } from '@jterrazz/typescript/rules';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import process from 'node:process';

import { pathFrom } from '../../kit/project/links.js';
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

    return target === undefined ? null : pathFrom(file, target);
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

// invariant: a rule is asked only when a reader sees what it finds, as a link that lands nowhere or a cell that vanished; spaces, blank lines, bare addresses and the choice between two marks look the same once shown, and are the formatter's.
const seen = (): string =>
    [
        ...Object.keys(TAUGHT),
        'MD011',
        'MD018',
        'MD029',
        'MD037',
        'MD042',
        'MD052',
        'MD056',
        'MD066',
        'MD068',
        'MD069',
        'MD070',
        'MD075',
        'MD083',
        'MD086',
        'MD091',
        'MD092',
        'MD094',
    ].join(',');

const settings = (): string[] => [
    '--no-cache',
    '--quiet',
    '--no-config',
    '--enable',
    seen(),
    '--config',
    // outside: a line may open on the number of an issue, `#42`, which GitHub shows as a link.
    'MD018.magiclink = true',
    '--config',
    // outside: an agent or a skill page titles itself with a frontmatter `name:`, as Claude Code reads it.
    String.raw`MD041.front-matter-title-pattern = '^\s*(name|title)\s*[:=]'`,
];

const binary = (): string =>
    join(dirname(createRequire(import.meta.url).resolve('rumdl/package.json')), 'bin/rumdl');

function run(root: string, args: readonly string[]): { error?: Error; output: string } {
    const { error, stderr, stdout } = spawnSync(
        process.execPath,
        [binary(), 'check', ...settings(), ...args],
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
