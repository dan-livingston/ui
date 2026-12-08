import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { declarationsOf, libraryCss, styledFiles } from '../fixtures/css.js';
import { walkSvelte } from '../fixtures/svelte-ast.js';

/** Physical properties with a logical equivalent (`inline-size`, `inset-inline-end`, `overflow-block`, …). */
const physicalProperty =
	/^(?:top|right|bottom|left|(?:min-|max-)?(?:width|height)|(?:margin|padding|scroll-margin|scroll-padding)-(?:top|right|bottom|left)|border-(?:top|right|bottom|left)(?:-(?:width|style|color))?|border-(?:top|bottom)-(?:left|right)-radius|overflow-[xy]|overscroll-behavior-[xy]|contain-intrinsic-(?:width|height))$/;

/** Shorthands whose values, past the first, fall on physical sides or corners. */
const perSideShorthand =
	/^(?:margin|padding|inset|scroll-margin|scroll-padding|border-(?:width|style|color|radius|spacing)|border-image-(?:width|outset|slice)|overflow|overscroll-behavior)$/;

const physicalKeyword = /^(?:text-align(?:-last)?|float|clear|justify-(?:self|items|content))$/;
const physicalArea = /\b(?:span-)?(?:left|right|top|bottom|[xy]-(?:self-)?(?:start|end))\b/;
const physicalFunction =
	/\banchor-size\([^)]*\b(?:self-)?(?:width|height)\b|\banchor\([^)]*\b(?:top|right|bottom|left)\b/;

const zero = /^[+-]?0*\.?0+[a-z%]*$/i;

/** The space- or slash-separated parts of a CSS value, leaving those inside parentheses together. */
function partsOf(value: string): string[] {
	const parts = [''];
	let depth = 0;
	for (const char of value.trim()) {
		depth += char === '(' ? 1 : char === ')' ? -1 : 0;
		if (depth === 0 && (/\s/.test(char) || char === '/')) {
			if (parts.at(-1)) parts.push('');
			if (char === '/') parts.splice(-1, 0, '/');
		} else {
			parts[parts.length - 1] += char;
		}
	}
	return parts.filter(Boolean);
}

/** Whether a `translate` value or `transform` function moves along the physical x axis. */
function movesSideways(property: string, value: string): boolean {
	if (property === 'translate') return !zero.test(partsOf(value)[0] ?? '0');
	if (property !== 'transform') return false;
	return [...value.matchAll(/\btranslate(?:X|3d)?\(\s*([^,)\s]+)/gi)].some(
		([, x]) => !zero.test(x)
	);
}

/** Declarations in `css` that name a physical side, axis or size where a logical one exists. */
function physicalStyles(css: string): string[] {
	return declarationsOf(css)
		.filter(
			({ property, value }) =>
				physicalProperty.test(property) ||
				(perSideShorthand.test(property) && partsOf(value).length > 1) ||
				(physicalKeyword.test(property) && /^(?:left|right)$/.test(value.trim())) ||
				physicalFunction.test(value) ||
				(/^(?:position|inset)-area$/.test(property) && physicalArea.test(value)) ||
				movesSideways(property, value)
		)
		.map(({ property, value }) => `${property}: ${value}`);
}

/**
 * The inline styles in a component or story, as one stylesheet: `style="…"` attributes,
 * `style:property` directives, and `style: '…'` strings in script, such as a story's args.
 */
function inlineCss(source: string): string {
	const declarations: string[] = [];
	const text = (value: unknown) =>
		Array.isArray(value)
			? value
					.map((part: { type: string; data?: string }) => (part.type === 'Text' ? part.data : ''))
					.join('')
			: '';
	walkSvelte(source, (node) => {
		if (node.type === 'Attribute' && node.name === 'style') declarations.push(text(node.value));
		if (node.type === 'StyleDirective') {
			declarations.push(`${String(node.name)}: ${text(node.value) || 'initial'}`);
		}
		const key = node.key as { name?: unknown; value?: unknown } | undefined;
		const value = node.value as { type?: unknown; value?: unknown } | undefined;
		if (
			node.type === 'Property' &&
			(key?.name ?? key?.value) === 'style' &&
			value?.type === 'Literal' &&
			typeof value.value === 'string'
		) {
			declarations.push(value.value);
		}
	});
	return `a { ${declarations.join('; ')} }`;
}

const files = styledFiles;

describe('logical properties', () => {
	it('finds files to check', () => {
		expect(files.length).toBeGreaterThan(0);
	});

	it.each(files)(
		'%s lays out with logical properties, so it mirrors in right-to-left text',
		(file) => {
			expect(physicalStyles(libraryCss(file))).toEqual([]);
			if (file.endsWith('.svelte')) {
				expect(physicalStyles(inlineCss(readFileSync(file, 'utf8')))).toEqual([]);
			}
		}
	);

	it('flags physical properties, per-side shorthands, keywords, functions and sideways moves', () => {
		expect(
			physicalStyles(`
				a {
					top: 0; right: 0; width: 1px; min-height: 1px; margin-left: 1px; padding-bottom: 1px;
					border-right: 1px solid; border-top-width: 1px; border-top-left-radius: 1px;
					overflow-y: auto; scroll-margin-top: 1px;
					margin: 0 1px; padding: 1px 2px 3px 4px; inset: 0 auto; border-radius: 1px / 2px;
					text-align: left; float: right;
					inline-size: anchor-size(width); inset-block-start: anchor(--a bottom);
					translate: 1px; transform: translateX(-50%) rotate(1deg);
					max-width: 1px; border-width: 1px 2px; clear: left; block-size: anchor-size(height);
					transform: translate(1px, 0); scale: 1; transform: translate3d(1px, 0, 0);
					overflow: hidden auto; overscroll-behavior: auto contain; scroll-padding: 1px 2px;
					border-color: red blue; overscroll-behavior-x: none; contain-intrinsic-width: 1px;
					text-align-last: right; justify-self: left; position-area: right span-bottom; inset-area: x-end;
					border-image-width: 1px 2px; border-image-outset: 0 1px; border-image-slice: 1 2; border-spacing: 1px 2px;
					& b { translate: 50% 0 }
				}
			`)
		).toEqual([
			'top: 0',
			'right: 0',
			'width: 1px',
			'min-height: 1px',
			'margin-left: 1px',
			'padding-bottom: 1px',
			'border-right: 1px solid',
			'border-top-width: 1px',
			'border-top-left-radius: 1px',
			'overflow-y: auto',
			'scroll-margin-top: 1px',
			'margin: 0 1px',
			'padding: 1px 2px 3px 4px',
			'inset: 0 auto',
			'border-radius: 1px / 2px',
			'text-align: left',
			'float: right',
			'inline-size: anchor-size(width)',
			'inset-block-start: anchor(--a bottom)',
			'translate: 1px',
			'transform: translateX(-50%) rotate(1deg)',
			'max-width: 1px',
			'border-width: 1px 2px',
			'clear: left',
			'block-size: anchor-size(height)',
			'transform: translate(1px, 0)',
			'transform: translate3d(1px, 0, 0)',
			'overflow: hidden auto',
			'overscroll-behavior: auto contain',
			'scroll-padding: 1px 2px',
			'border-color: red blue',
			'overscroll-behavior-x: none',
			'contain-intrinsic-width: 1px',
			'text-align-last: right',
			'justify-self: left',
			'position-area: right span-bottom',
			'inset-area: x-end',
			'border-image-width: 1px 2px',
			'border-image-outset: 0 1px',
			'border-image-slice: 1 2',
			'border-spacing: 1px 2px',
			'translate: 50% 0'
		]);
	});

	it('accepts logical properties, one-value shorthands and moves along the block axis', () => {
		expect(
			physicalStyles(`
				a {
					inset-inline-end: 0; inline-size: 1px; min-block-size: 1px; margin-inline: 1px 2px;
					padding-block: 1px; border-inline-start: 1px solid; border-start-end-radius: 1px;
					margin: 0; inset: auto; border: 1px solid; border-radius: var(--r); overflow: auto;
					padding: min(var(--a, 1px), 2px); text-align: start; float: inline-end;
					position-area: self-block-end span-self-inline-end; position-area: var(--popup-area);
					justify-self: end;
					inline-size: anchor-size(inline); max-block-size: min(var(--line-height), 100%);
					translate: 0 -50%; transform: translateY(1px) translate(0, 2px); --custom-width: 1px;
				}
			`)
		).toEqual([]);
	});

	it('reads inline styles from attributes, directives and script', () => {
		expect(
			physicalStyles(
				inlineCss(`
					<script>const args = { style: 'width: 1px' }; const other = { title: 'height: 1px' };</script>
					<div style="left: 0; inline-size: 1px"></div>
					<div style:margin-right="1px" style:block-size={size}></div>
					<Story args={{ style: 'padding: 1px 2px' }} />
				`)
			)
		).toEqual(['width: 1px', 'left: 0', 'margin-right: 1px', 'padding: 1px 2px']);
	});
});
