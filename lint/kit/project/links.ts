import { posix } from 'node:path';

export type LinkForm = 'autolink' | 'html' | 'markdown' | 'reference';

export type Link = {
    form: LinkForm;
    /** Whether the target is a picture shown in the page rather than a place it leads to. */
    image: boolean;
    /** What the reader sees: the text of a link, the alternative text of a picture, `null` when an HTML picture states none. */
    label: null | string;
    offset: number;
    target: string;
};

const INLINE =
    /(?<bang>!?)\[(?<label>(?:[^[\]]|\[[^\]]*\]\([^)]*\)|\[[^\]]*\])*)\]\(\s*(?:<(?<angled>[^>]*)>|(?<bare>[^\s)]+))(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/gu;

const DEFINITION = /^ {0,3}\[(?<label>[^\]^][^\]]*)\]:\s*<?(?<target>[^\s>]+)>?/gmu;

const AUTOLINK = /<(?<target>https?:\/\/[^\s>]+)>/gu;

// outside: a quoted HTML attribute may itself contain a greater-than sign.
export const ATTRIBUTES = String.raw`(?:"[^"]*"|'[^']*'|[^<>"'])*`;

const TAG = new RegExp(
    String.raw`<(?<name>[a-z][\w:-]*)(?=[\s/>])(?<attributes>${ATTRIBUTES})>`,
    'giu',
);

const ATTRIBUTE =
    /\s(?<name>[^\s=/<>]+)\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)'|(?<bare>[^\s>"']+))/gu;

function attribute(attributes: string, name: string): string | undefined {
    for (const { groups } of attributes.matchAll(ATTRIBUTE)) {
        if (groups?.name?.toLowerCase() === name) {
            return groups.double ?? groups.single ?? groups.bare;
        }
    }

    return undefined;
}

export function htmlAnchors(prose: string): string[] {
    return [...prose.matchAll(TAG)].flatMap(({ 0: text }) =>
        [attribute(text, 'id'), attribute(text, 'name')].filter(
            (value): value is string => value !== undefined && value !== '',
        ),
    );
}

// outside: `srcset` lists candidates apart by commas, each an address and an optional width or density.
const candidates = (srcset: string): string[] =>
    srcset
        .split(',')
        .map((candidate) => candidate.trim().split(/\s/u)[0] ?? '')
        .filter((address) => address !== '');

function inlineLinks(text: string, cited: string, base = 0): Link[] {
    return [...text.matchAll(INLINE)].flatMap(({ groups = {}, index }) => {
        const inner = groups.label ?? '';
        const offset = base + index;
        const from = offset + (groups.bang ?? '').length + 1;
        const label = cited.slice(from, from + inner.length);

        return [
            {
                form: 'markdown' as const,
                image: groups.bang === '!',
                label,
                offset,
                target: groups.angled ?? groups.bare ?? '',
            },
            ...(groups.bang === '!' ? [] : inlineLinks(inner, cited, from)),
        ];
    });
}

function htmlLinks(text: string, cited: string): Link[] {
    return [...text.matchAll(TAG)].flatMap(({ 0: tag, groups = {}, index }): Link[] => {
        const name = (groups.name ?? '').toLowerCase();
        const attributes = groups.attributes ?? '';
        const at = { form: 'html' as const, offset: index };
        if (name === 'a') {
            const target = attribute(attributes, 'href');
            const end = text.indexOf('</a>', index);
            const label = cited.slice(index + tag.length, end === -1 ? undefined : end);

            return target === undefined ? [] : [{ ...at, image: false, label, target }];
        }
        if (!['img', 'source', 'video'].includes(name)) {
            return [];
        }
        const label = name === 'img' ? (attribute(attributes, 'alt') ?? null) : '';
        const src = attribute(attributes, 'src');
        const targets = [
            ...(src === undefined ? [] : [src]),
            ...candidates(attribute(attributes, 'srcset') ?? ''),
        ];

        return targets.map((target) => ({ ...at, image: true, label, target }));
    });
}

/** Every link and picture of a page, Markdown's and HTML's, in the order they are written: found where no code hides them, labelled by the page as `cited` keeps it. */
export function linksOf(prose: string, cited: string): Link[] {
    const definitions = [...prose.matchAll(DEFINITION)].map(({ groups = {}, index }) => ({
        form: 'reference' as const,
        image: false,
        label: groups.label ?? '',
        offset: index,
        target: groups.target ?? '',
    }));
    const autolinks = [...prose.matchAll(AUTOLINK)].map(({ groups = {}, index }) => ({
        form: 'autolink' as const,
        image: false,
        label: groups.target ?? '',
        offset: index,
        target: groups.target ?? '',
    }));

    return [
        ...inlineLinks(prose, cited),
        ...definitions,
        ...autolinks,
        ...htmlLinks(prose, cited),
    ].toSorted((left, right) => left.offset - right.offset);
}

const SCHEME = /^(?:[a-z][a-z\d+.-]*:|\/\/)/iu;

export type Target = { anchor: string; path: string };

export const decoded = (text: string): string => {
    try {
        return decodeURIComponent(text);
    } catch {
        return text;
    }
};

/** A target inside this repository, its path and its anchor apart; `null` for an address elsewhere. */
export function localTarget(target: string): null | Target {
    if (SCHEME.test(target)) {
        return null;
    }
    const [path = '', anchor = ''] = target.split('#', 2);

    return { anchor: decoded(anchor), path: decoded(path.split('?')[0] ?? '') };
}

export const climbsOut = (from: string, target: string): boolean => {
    let depth = target.startsWith('/') ? 0 : from.split('/').length - 1;

    return target.split('/').some((segment) => {
        depth += segment === '..' ? -1 : Number(segment !== '' && segment !== '.');

        return depth < 0;
    });
};

// outside: GitHub reads a link that opens on `/` from the root of the repository.
export function pathFrom(from: string, target: string): string {
    if (target === '') {
        return from;
    }
    const folder = target.startsWith('/') ? '.' : posix.dirname(from);

    return posix.join(folder, target).replace(/\/$/u, '');
}
