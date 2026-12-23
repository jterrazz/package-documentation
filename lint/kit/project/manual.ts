type PageAnchor = `${string}.md#${string}`;

// outside: a message of this package is read in somebody else's repository, which holds none of its pages, so it names them by an address that opens anywhere.
const MANUAL = 'https://github.com/jterrazz/package-documentation/blob/main/docs';

/** The address of a passage of this package's own manual, its page named from `docs/`. */
export const manualAt = <Page extends PageAnchor>(page: Page): `${typeof MANUAL}/${Page}` =>
    `${MANUAL}/${page}`;
