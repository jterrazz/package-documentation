import { describe, expect, test } from 'vitest';

import { masked } from '../masked.js';

describe('masked', () => {
    test.each([
        ['# Title', false],
        ['#', false],
        ['#tag', true],
        ['See # Title', true],
    ] as const)('indentation after %s follows the preceding block', (line, visible) => {
        // Given - four spaces after a heading or a paragraph
        const text = [
            '<!-- GENERATED:table -->',
            line,
            '    sample',
            '<!-- /GENERATED:table -->',
        ].join('\n');
        // Then - only the paragraph continues
        expect(masked(text, true).prose.includes('sample')).toBe(visible);
    });

    test('indented examples can start right below a generated marker', () => {
        // Given - two spellings of a tab stop followed by an unindented heading
        const text =
            '<!-- GENERATED:table -->\n\t<a id="tab"></a>\n  \t<h2>Map</h2>\n## Map\n<!-- /GENERATED:table -->';

        // Then - only the heading remains, with all line and column offsets intact
        const { prose } = masked(text, true);
        expect(prose.trim()).toBe('## Map');
        expect(prose.indexOf('## Map')).toBe(text.indexOf('## Map'));
    });

    test('keeps continuation text under a wide marker after a loose paragraph', () => {
        // Given - the ten-character indent starts code only when four spaces remain
        const text = [
            '<!-- GENERATED:numbers -->',
            '10.   Item',
            '  ',
            '        More    text',
            '   ',
            '          example',
            '<!-- /GENERATED:numbers -->',
        ].join('\n');

        // Then - only leading indentation counts and a whitespace-only line separates paragraphs
        const lines = masked(text, true)
            .prose.split('\n')
            .filter((line) => line.trim() !== '');
        expect(lines).toStrictEqual(['10.   Item', '        More    text']);
    });

    test('dedents a generated list one level at a time', () => {
        // Given - the link resumes the second item after the innermost child
        const text = [
            '<!-- GENERATED:nested -->',
            '- Outer',
            '  - Inner',
            '    - Third',
            '',
            '    <a id="back"></a>',
            '',
            '        <a id="example"></a>',
            '  First',
            '',
            '      code',
            '<!-- /GENERATED:nested -->',
        ].join('\n');

        // Then - four spaces identify a child, eight an example of that child
        const lines = masked(text, true)
            .prose.split('\n')
            .filter((line) => line.trim() !== '');
        expect(lines).toStrictEqual([
            '- Outer',
            '  - Inner',
            '    - Third',
            '    <a id="back"></a>',
            '  First',
        ]);
    });

    test('a dash in a paragraph cannot start a list', () => {
        // Given - the indented example follows prose with punctuation
        const text = '<!-- GENERATED:cards -->\nA - B\n\n    hidden\n<!-- /GENERATED:cards -->';

        // Then - four spaces still open a code block
        expect(masked(text, true).prose.trim()).toBe('A - B');
    });

    test('counts indentation inside a generated list from the body of the item', () => {
        // Given - a short continuation and a code sample under each marker
        const text = [
            '<!-- GENERATED:items -->',
            '- Item',
            '',
            '    <a id="link"></a>',
            '',
            '      <a id="sample"></a>',
            '1. Item',
            '',
            '      <a id="numbered"></a>',
            '',
            '       <a id="other"></a>',
            'Outside',
            '',
            '    <h3>Example</h3>',
            '<!-- /GENERATED:items -->',
        ].join('\n');

        // Then - hide the examples but keep the list text
        const lines = masked(text, true)
            .prose.split('\n')
            .filter((line) => line.trim() !== '');
        expect(lines).toStrictEqual([
            '- Item',
            '    <a id="link"></a>',
            '1. Item',
            '      <a id="numbered"></a>',
            'Outside',
        ]);
    });
});
