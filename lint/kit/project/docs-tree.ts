import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';

import { climbsOut, pathFrom } from './links.js';
import { linkedFrom } from './page.js';

/** What a repository's manual is, read once: every rule about its shape is a function of this value. */
export type DocsTree = {
    /** The text of the root `CLAUDE.md`, or `null` when there is none. */
    readonly brief: null | string;
    /** Whether the repository holds no code to build: a README alone may then explain it. */
    readonly content: boolean;
    /** Every path under `docs/`, sorted, a folder with its trailing slash, `docs/` itself included. */
    readonly files: readonly string[];
    /** The text of the root `README.md` and of every Markdown page under `docs/`, by path. */
    readonly pages: Readonly<Record<string, string>>;
    /** Repository-root links that resolve inside this checkout. */
    readonly rooted?: readonly string[];
    /** What asks the manual for its release guide. */
    readonly ships: {
        /** A `Dockerfile` at the root or at a workspace member's. */
        readonly dockerfile: boolean;
        /** An `.infrastructure/` folder at either. */
        readonly infrastructure: boolean;
        /** A root npm publishes: a library or a cli that is not private. */
        readonly publishable: boolean;
    };
    /** Whether a root `AGENTS.md` says something else than `CLAUDE.md`: a file of its own, not a symlink to it. */
    readonly secondBrief: boolean;
};

function under(root: string, folder: string): string[] {
    const entries = readdirSync(join(root, folder), { withFileTypes: true }).toSorted((a, b) =>
        a.name < b.name ? -1 : 1,
    );

    return [
        `${folder}/`,
        ...entries.flatMap((entry) => {
            const path = `${folder}/${entry.name}`;

            return entry.isDirectory() ? under(root, path) : [path];
        }),
    ];
}

function textOf(path: string): null | string {
    try {
        return readFileSync(path, 'utf8');
    } catch {
        return null;
    }
}

function realOf(path: string): null | string {
    try {
        return lstatSync(path).isDirectory() ? null : realpathSync(path);
    } catch {
        return null;
    }
}

function holdsDockerfile(folder: string): boolean {
    try {
        return readdirSync(folder).some(
            (name) => name === 'Dockerfile' || name.startsWith('Dockerfile.'),
        );
    } catch {
        return false;
    }
}

/** What a disk does not say of a repository, which its settings declare. */
export type Declared = {
    /** Whether it holds no code to build. */
    readonly content: boolean;
    /** The folders of its workspace, from the root: each may ship something too. */
    readonly members?: readonly string[];
    /** Whether npm receives it. */
    readonly publishable: boolean;
};

function heldAt(root: string, path: string): boolean {
    try {
        const rest = relative(realpathSync(root), realpathSync(join(root, path)));
        return !isAbsolute(rest) && rest.split(sep)[0] !== '..';
    } catch {
        return false;
    }
}

/** Reads the manual of the repository at `root`. */
export function readDocsTree(
    root: string,
    // Stryker disable next-line ArrayDeclaration: a stand-in member names a folder no repository holds, which ships nothing
    { content, members = [], publishable }: Declared,
): DocsTree {
    const files = existsSync(join(root, 'docs')) ? under(root, 'docs') : [];
    const pages = ['README.md', ...files.filter((path) => path.endsWith('.md'))].flatMap((path) => {
        const text = textOf(join(root, path));

        return text === null ? [] : [[path, text] as const];
    });
    const candidates = pages.flatMap(([path, text]) =>
        linkedFrom(path, text)
            .filter((target) => target.startsWith('/') && !climbsOut(path, target))
            .map((target) => pathFrom(path, target)),
    );
    const rooted = [...new Set(candidates)].filter((path) => heldAt(root, path));
    const agents = realOf(join(root, 'AGENTS.md'));
    const shipping = [root, ...members.map((member) => join(root, member))];

    return {
        brief: textOf(join(root, 'CLAUDE.md')),
        content,
        files,
        pages: Object.fromEntries(pages),
        rooted,
        secondBrief: agents !== null && agents !== realOf(join(root, 'CLAUDE.md')),
        ships: {
            dockerfile: shipping.some((folder) => holdsDockerfile(folder)),
            infrastructure: shipping.some((folder) => existsSync(join(folder, '.infrastructure'))),
            publishable,
        },
    };
}
