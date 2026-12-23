import type { Located, Teaching } from '@jterrazz/typescript/rules';

/** Hands over one finding: the rule by its name, where it is, what was found and how to repair it. */
export type Report = (name: string, at: Located, teaching: Teaching) => void;
