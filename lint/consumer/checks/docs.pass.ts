import {
    filesKeptByteForByte,
    ignoredPaths,
    publishes,
    readManifest,
    readText,
    refusal,
    workspaceMembers,
} from '@jterrazz/typescript/rules';
import type { Context, Finding, Pass, PassResult } from '@jterrazz/typescript/rules';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Judged, PageRule } from '../../kit/checker/judged.js';
import { readDocsTree } from '../../kit/project/docs-tree.js';
import { localTarget, pathFrom } from '../../kit/project/links.js';
import { manualAt } from '../../kit/project/manual.js';
import { readPage } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';
import { repositoryName } from '../../kit/project/repository.js';
import { pagesIn } from '../../kit/project/scope.js';
import { settingsIn } from '../../kit/project/settings.js';
import type { ReadSettings } from '../../kit/project/settings.js';
import { SECTION } from '../catalogue/rows.js';
import { heavyAsset, isAnimated, unusedAsset } from './docs.assets.js';
import { airlessFences, flatSections, longBlocks } from './docs.blocks.js';
import { checkNamed } from './docs.check.js';
import { auditDocs } from './docs.js';
import { anchorsIn, citedPaths, isTestFile, ownAddresses, unreadLinks } from './docs.links.js';
import type { Ground } from './docs.links.js';
import { alternativeTexts, themes } from './docs.pictures.js';
import { secretsOfTheHouse } from './docs.privacy.js';
import { findingOf, rumdl, targetOf } from './docs.rumdl.js';
import type { Warning } from './docs.rumdl.js';
import { mermaid, schemas } from './docs.schemas.js';
import { frontmatter, namedPages, unlinkedReferences } from './docs.skills.js';
import { ending, opening } from './docs.titles.js';
import { dashes, finishable, plainWords, vagueLinks } from './docs.words.js';

const ASSETS = 'docs/_assets/';

const at = (path: string, { column, fix, found, line, name }: Judged): Finding =>
    checkNamed(name).finding(
        {
            ...(column === undefined ? {} : { column }),
            ...(line === undefined ? {} : { line }),
            path,
        },
        { fix, found },
    );

export function targetsOf({ cited, links, path }: Page): string[] {
    return [
        ...links.flatMap(({ target }) => {
            const local = localTarget(target)?.path ?? '';

            return local === '' ? [] : [pathFrom(path, local)];
        }),
        ...[...cited.matchAll(/`(?<path>[\w./-]+)`/gu)].map(({ groups }) => groups?.path ?? ''),
    ];
}

function groundOf(root: string, pages: readonly Page[]): Ground {
    const targets = pages.flatMap(targetsOf);
    const ignored = ignoredPaths(root, [
        ...new Set(targets.filter((path) => path !== '' && !/^(?:\.\.|\/)/u.test(path))),
    ]);

    return {
        exists: (path) => existsSync(join(root, path)),
        isIgnored: (path) => ignored.has(path) || ignored.has(`${path}/`),
        anchors: anchorsIn(pages),
    };
}

async function auditTree({ config, root }: Context): Promise<readonly Finding[]> {
    const { resolved } = await config();
    const publishable = publishes(resolved.declaration, readManifest(root) ?? {});

    return auditDocs(
        readDocsTree(root, {
            content: resolved.declaration?.kind === 'content',
            members: workspaceMembers(root),
            publishable,
        }),
    );
}

function auditAssets(root: string, files: readonly string[], texts: readonly Text[]): Finding[] {
    return files
        .filter((path) => path.startsWith(ASSETS))
        .flatMap((path) => {
            const bytes = readFileSync(join(root, path));
            const name = path.slice(ASSETS.length);
            const isUsed = texts.some(([, text]) => text.includes(name));
            const asset = { animated: isAnimated(path, bytes), path, size: bytes.length };

            return [...heavyAsset(asset), ...(isUsed ? [] : [unusedAsset()])].map((judged) =>
                at(path, judged),
            );
        });
}

type Lesson = Parameters<typeof refusal>[0];

const stopped = (lesson: Lesson): PassResult => ({ failed: true, lines: [refusal(lesson)] });

function rulesOf(
    { isPublic, words }: ReadSettings,
    ground: Ground,
    name: string | undefined,
): PageRule[] {
    return [
        frontmatter,
        opening,
        ending,
        unreadLinks(ground),
        citedPaths(ground),
        namedPages(ground.exists, { anchors: ground.anchors, name }),
        alternativeTexts,
        themes(ground.exists),
        mermaid,
        schemas,
        vagueLinks,
        finishable,
        plainWords(words),
        dashes,
        longBlocks,
        airlessFences,
        flatSections,
        ...(isPublic ? [secretsOfTheHouse] : []),
    ];
}

type Text = readonly [path: string, text: string];

/** Any text can point at an asset. Otherwise tests only contribute their Markdown anchor targets. */
export function textsOf(root: string, paths: readonly string[]): Text[] {
    const inputs = paths.some((path) => path.startsWith(ASSETS))
        ? paths
        : paths.filter((path) => path.endsWith('.md') || !isTestFile(path));

    return inputs.map((path) => [path, readText(root, path) ?? '']);
}

function auditAddresses(root: string, texts: readonly Text[], ground: Ground): Finding[] {
    const repository = repositoryName(root);
    if (repository === null) {
        return [];
    }
    const judge = ownAddresses(repository, ground);

    return texts
        .filter(([path]) => !isTestFile(path))
        .flatMap(([path, text]) => judge(text).map((judged) => at(path, judged)));
}

function auditTexts(
    root: string,
    {
        scope,
        settings,
        texts,
        warnings,
    }: {
        scope: readonly string[];
        settings: ReadSettings;
        texts: readonly Text[];
        warnings: readonly Warning[];
    },
): Finding[] {
    // invariant: a page out of scope is never judged, yet a link may name one of its headings.
    const known = texts
        .filter(([path]) => path.endsWith('.md'))
        .map(([path, text]) => readPage(path, text));
    const inScope = new Set(scope);
    const pages = known.filter(({ path }) => inScope.has(path));
    const ground = groundOf(root, known);
    const rules = rulesOf(settings, ground, readManifest(root)?.name);
    const isForgiven = (target: null | string): boolean =>
        target !== null && ground.isIgnored(target);

    return [
        ...warnings
            .filter((warning) => !isForgiven(targetOf(warning)))
            .map((warning) => findingOf(warning)),
        ...pages.flatMap((page) =>
            rules.flatMap((rule) => rule(page)).map((one) => at(page.path, one)),
        ),
        ...unlinkedReferences(pages).map(({ judged, path }) => at(path, judged)),
        ...auditAddresses(root, texts, ground),
    ];
}

/** The whole gate: the manual of the repository, then every page of it. */
export const docsPass: Pass = Object.freeze({
    async check(context: Context): Promise<PassResult> {
        const { files, fix, root } = context;
        const member = context.value('--member');
        if (member !== undefined) {
            return stopped({
                fix: `list docs() in the studio.config.ts of the root, and take it out of the one of ${member}`,
                found: `${member} lists docs()`,
                read: manualAt('guides/adopt.md#in-a-monorepo'),
                why: 'a manual answers for a whole repository, and only its root holds one',
            });
        }
        const isKept = await filesKeptByteForByte(context);
        const paths = files().filter((path) => !isKept(path));
        const { resolved } = await context.config();
        const settings = settingsIn(resolved.sections[SECTION]);
        const scope = pagesIn(paths, settings.pages);
        const { problem, warnings } = rumdl(root, scope, fix);
        if (problem !== null) {
            return stopped({
                fix: 'install the dependencies again, then run again',
                found: `rumdl could not judge the pages: ${problem}`,
                read: manualAt('reference/rules.md#page-is-well-formed'),
                why: 'a tool that never ran found nothing, and green would say that the pages hold',
            });
        }
        // invariant: read once rumdl has written its repairs, so every line named is the line on disk.
        const texts = textsOf(root, paths);

        return {
            findings: [
                ...(await auditTree(context)),
                ...auditAssets(root, paths, texts),
                ...auditTexts(root, { scope, settings, texts, warnings }),
            ],
        };
    },
    valued: ['--member'],
});
