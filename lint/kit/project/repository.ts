import { readManifest } from '@jterrazz/typescript/rules';
import { spawnSync } from 'node:child_process';

const GITHUB = /github\.com[/:](?<owner>[\w.-]+)\/(?<name>[\w.-]+?)(?:\.git)?\/?$/iu;

const nameIn = (address: string): null | string => {
    const { name, owner } = GITHUB.exec(address.trim())?.groups ?? {};

    return name === undefined || owner === undefined ? null : `${owner}/${name}`;
};

function declared(root: string): string {
    const repository = readManifest(root)?.repository;
    if (typeof repository === 'string') {
        return repository;
    }
    const url: unknown =
        typeof repository === 'object' && repository !== null
            ? Reflect.get(repository, 'url')
            : undefined;

    return typeof url === 'string' ? url : '';
}

/** The `owner/name` GitHub knows this repository by: its manifest's, else its `origin`'s; `null` when neither says. */
export function repositoryName(root: string): null | string {
    const fromManifest = nameIn(declared(root));
    if (fromManifest !== null) {
        return fromManifest;
    }
    const origin = spawnSync('git', ['remote', 'get-url', 'origin'], {
        cwd: root,
        encoding: 'utf8',
    });

    return origin.status === 0 ? nameIn(origin.stdout) : null;
}
