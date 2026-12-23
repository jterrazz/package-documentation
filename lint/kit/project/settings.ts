/** What a repository says of its own pages, the `docs` section of `studio.config.ts`. */
export type DocsSettings = {
    /** Whether strangers read these pages: `true` refuses what a public page must not give away. */
    public?: boolean;
    /** The words this repository does not write, each with the one it writes instead. */
    words?: Readonly<Record<string, string>>;
};

export type ReadSettings = { isPublic: boolean; words: Readonly<Record<string, string>> };

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/** The section as the gate reads it, whatever shape the file gave it. */
export function settingsIn(section: unknown): ReadSettings {
    const { public: isPublic, words } = isRecord(section) ? section : {};
    const written = Object.entries(isRecord(words) ? words : {}).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
    );

    return { isPublic: isPublic === true, words: Object.fromEntries(written) };
}

declare module '@jterrazz/typescript/config' {
    interface JterrazzConfig {
        /** What `@jterrazz/documentation` reads. */
        docs?: DocsSettings;
    }
}
