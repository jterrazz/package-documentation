import { refusal } from '@jterrazz/typescript/rules';
import type { Lesson } from '@jterrazz/typescript/rules';
import process from 'node:process';

/** Says in four parts why the command stops, on the stream errors are read from. */
export function refused(lesson: Lesson): number {
    process.stderr.write(`${refusal(lesson)}\n`);

    return 1;
}
