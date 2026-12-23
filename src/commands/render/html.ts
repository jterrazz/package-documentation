import { Marked } from 'marked';
import type { Tokens } from 'marked';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

import { slugger } from '../../../lint/kit/project/slug.js';

const FRONTMATTER = /^---\n.*?\n---(?:\n|$)/su;

// outside: the five callouts GitHub draws from a quote that opens on `[!NOTE]` and its siblings.
const CALLOUT = /^<p>\[!(?<kind>NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br>)?\s*/u;

const titled = (kind: string): string => `${kind.charAt(0)}${kind.slice(1).toLowerCase()}`;

/** The body GitHub makes of a page: its headings anchored, its tables, its task lists and its callouts. */
export function bodyOf(markdown: string): string {
    const slugOf = slugger();
    const marked = new Marked({
        renderer: {
            blockquote({ tokens }: Tokens.Blockquote): string {
                const body = this.parser.parse(tokens);
                const kind = CALLOUT.exec(body)?.groups?.kind;

                return kind === undefined
                    ? `<blockquote>\n${body}</blockquote>\n`
                    : `<div class="markdown-alert markdown-alert-${kind.toLowerCase()}"><p class="markdown-alert-title">${titled(kind)}</p>\n${body.replace(CALLOUT, '<p>')}</div>\n`;
            },
            heading({ depth, text, tokens }: Tokens.Heading): string {
                const level = String(depth);

                return `<h${level} id="${slugOf(text)}">${this.parser.parseInline(tokens)}</h${level}>\n`;
            },
        },
    });

    return marked.parse(markdown.replace(FRONTMATTER, ''), { async: false });
}

const stylesheet = (): string =>
    readFileSync(
        createRequire(import.meta.url).resolve('github-markdown-css/github-markdown.css'),
        'utf8',
    );

/** A whole document that shows a page, its relative pictures read from `folder`. */
export const documentOf = (markdown: string, folder: string): string =>
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<base href="${pathToFileURL(folder).href}/">
<style>${stylesheet()}
body { margin: 0; background: var(--bgColor-default); }
.markdown-body { box-sizing: border-box; max-width: 100%; padding: 16px; }
</style>
</head>
<body><main class="markdown-body">${bodyOf(markdown)}</main></body>
</html>
`;
