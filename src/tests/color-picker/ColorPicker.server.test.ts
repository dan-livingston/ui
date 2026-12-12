import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ColorPickerFixture from '../fixtures/ColorPickerFixture.svelte';
import {
	byId,
	has,
	hasClass,
	hiddenIn,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof ColorPickerFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(ColorPickerFixture, { props }).body);

const areaIn = (elements: ServerElement[]) =>
	one(elements, has('aria-label', 'Saturation and brightness'));
const hueIn = (elements: ServerElement[]) => one(elements, has('aria-label', 'Hue'));
const hexIn = (elements: ServerElement[]) => one(elements, has('type', 'text'));
const groupIn = (elements: ServerElement[]) => one(elements, has('role', 'group'));

describe('ColorPicker on the server', () => {
	it('renders a group named by its label, around two focusable sliders and a hex field', () => {
		const elements = renderElements({ value: '#3366cc' });
		const group = groupIn(elements);
		const area = areaIn(elements);
		const hue = hueIn(elements);
		const hex = hexIn(elements);

		expect(byId(elements, group.attributes['aria-labelledby']).text).toBe('Accent');
		expect(area.attributes).toMatchObject({
			role: 'slider',
			tabindex: '0',
			'aria-valuenow': '75',
			'aria-valuemin': '0',
			'aria-valuemax': '100',
			'aria-valuetext': 'Saturation 75%, brightness 80%'
		});
		expect(area.attributes.style).toContain('inset-inline-start: 75%');
		expect(area.attributes.style).toContain('inset-block-end: 80%');
		expect(hue.attributes).toMatchObject({
			role: 'slider',
			tabindex: '0',
			'aria-valuenow': '220',
			'aria-valuemin': '0',
			'aria-valuemax': '360',
			'aria-orientation': 'horizontal'
		});
		expect(hue.attributes['aria-valuetext']).toBe('220 degrees');
		expect(hex.attributes.value).toBe('#3366cc');
		expect(one(elements, has('for', String(hex.attributes.id))).text).toBe('Hex');
	});

	it('paints the area in the value’s hue and the swatch in the value', () => {
		const elements = renderElements({ value: '#3366cc' });

		// The hue at full saturation and brightness, #0055ff.
		expect(one(elements, hasClass('area')).attributes.style).toBe(
			'background-color: oklch(53.32% 0.2596 262.64);'
		);
		expect(one(elements, hasClass('swatch')).attributes.style).toBe(
			'background-color: oklch(53.25% 0.1679 262.29);'
		);
	});

	it('renders black without a value, as a native color input does', () => {
		const elements = renderElements();

		expect(hexIn(elements).attributes.value).toBe('#000000');
		expect(hiddenIn(elements).attributes.value).toBe('#000000');
		expect(areaIn(elements).attributes['aria-valuetext']).toBe('Saturation 0%, brightness 0%');
	});

	it('renders a short or capitalized hex value as six lowercase digits', () => {
		const elements = renderElements({ value: '#F0A' });

		expect(hexIn(elements).attributes.value).toBe('#ff00aa');
		expect(hiddenIn(elements).attributes.value).toBe('#ff00aa');
	});

	it('submits its value under its name, to the form it names', () => {
		const elements = renderElements({ value: '#3366cc', name: 'accent', form: 'theme' });
		const hidden = hiddenIn(elements);

		expect(hidden.attributes).toMatchObject({ name: 'accent', form: 'theme', value: '#3366cc' });
		expect(hidden.attributes).not.toHaveProperty('disabled');
		expect(hexIn(elements).attributes).toMatchObject({ form: 'theme' });
		expect(hexIn(elements).attributes).not.toHaveProperty('name');
	});

	it('renders a disabled picker out of the tab order, submitting nothing', () => {
		const elements = renderElements({ disabled: true, name: 'accent' });

		for (const slider of [areaIn(elements), hueIn(elements)]) {
			expect(slider.attributes['aria-disabled']).toBe('true');
			expect(slider.attributes).not.toHaveProperty('tabindex');
		}
		expect(hexIn(elements).attributes).toHaveProperty('disabled');
		expect(hiddenIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders the description and error and links them to every control', () => {
		const elements = renderElements({
			description: 'Used for links.',
			error: 'Too light.',
			'aria-describedby': 'brand'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('Used for links.');
		expect(error.text).toBe('Too light.');
		for (const control of [areaIn(elements), hueIn(elements), hexIn(elements)]) {
			expect(control.attributes).toMatchObject({
				'aria-describedby': `${description.attributes.id} ${error.attributes.id} brand`,
				'aria-invalid': 'true'
			});
		}
	});

	it('names the group by its label, then a consumer aria-labelledby', () => {
		const elements = renderElements({ 'aria-labelledby': 'theme' });
		const label = one(elements, hasClass('label'));

		expect(groupIn(elements).attributes['aria-labelledby']).toBe(`${label.attributes.id} theme`);
	});

	it('gives two instances distinct ids', () => {
		const elements = renderElements({ copies: 2 });
		const labels = elements.filter(hasClass('label'));
		const fields = elements.filter(isTag('input')).filter(has('type', 'text'));

		expect(labels).toHaveLength(2);
		expect(labels[0].attributes.id).not.toBe(labels[1].attributes.id);
		expect(fields[0].attributes.id).not.toBe(fields[1].attributes.id);
	});
});
