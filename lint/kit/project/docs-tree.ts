import { workspaceMembers } from '@jterrazz/typescript/rules';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

/** What a repository's manual is, read once: every rule about its shape is a function of this value. */
export type DocsTree = {
    /** The text of the root `CLAUDE.md`, or `null` when there is none. */
    readonly brief: null | string;
    /** Every path under `docs/`, sorted, a folder with its trailing slash, `docs/` itself included. */
    readonly files: readonly string[];
    /** The text of the root `README.md` and of every Markdown page under `docs/`, by path. */
    readonly pages: Readonly<Record<string, string>>;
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

/** Reads the manual of the repository at `root`; `publishable` says whether npm receives it, which its settings declare. */
export function readDocsTree(root: string, { publishable }: { publishable: boolean }): DocsTree {
    const files = existsSync(join(root, 'docs')) ? under(root, 'docs') : [];
    const pages = ['README.md', ...files.filter((path) => path.endsWith('.md'))].flatMap((path) => {
        const text = textOf(join(root, path));

        return text === null ? [] : [[path, text] as const];
    });
    const agents = realOf(join(root, 'AGENTS.md'));
    const shipping = [root, ...workspaceMembers(root).map((member) => join(root, member))];

    return {
        brief: textOf(join(root, 'CLAUDE.md')),
        files,
        pages: Object.fromEntries(pages),
        secondBrief: agents !== null && agents !== realOf(join(root, 'CLAUDE.md')),
        ships: {
            dockerfile: shipping.some((folder) => holdsDockerfile(folder)),
            infrastructure: shipping.some((folder) => existsSync(join(folder, '.infrastructure'))),
            publishable,
        },
    };
}
