import process from 'node:process';

import { manualAt } from '../../lint/kit/project/manual.js';
import { refused } from './refused.js';

const HELP = `Usage: documentation render [<page>...]

Shows pages as GitHub does: a phone in the dark, a desk in the light.
It saves both under .artifacts/documentation/, then says what a phone cuts
and which pictures are broken. With no page, it takes README.md and docs/.

  -h, --help  Print this help

Read: ${manualAt('guides/render-pages.md#render-everything')}
`;

const ASKS_FOR_HELP: ReadonlySet<string | undefined> = new Set([undefined, '--help', '-h', 'help']);

/** Runs one line of the `documentation` command, and gives its exit code. */
export async function main(args: readonly string[]): Promise<number> {
    const [command, ...rest] = args;
    if (ASKS_FOR_HELP.has(command) || rest.includes('--help') || rest.includes('-h')) {
        process.stdout.write(HELP);

        return 0;
    }
    if (command !== 'render') {
        return refused({
            fix: 'run `documentation render`',
            found: `\`documentation\` has no command named ${String(command)}`,
            read: manualAt('guides/render-pages.md#render-everything'),
            why: 'it shows pages and nothing else: `typescript check` is what judges them',
        });
    }
    const flag = rest.find((argument) => argument.startsWith('-'));
    if (flag !== undefined) {
        return refused({
            fix: `drop ${flag}, and name the pages to show, or none for all of them`,
            found: `\`documentation render\` has no flag ${flag}`,
            read: manualAt('guides/render-pages.md#render-everything'),
            why: 'a flag it does not read would be ignored, and the run would not be the one you asked for',
        });
    }
    const { render } = await import('./render/render.command.js');

    return await render(process.cwd(), rest);
}
