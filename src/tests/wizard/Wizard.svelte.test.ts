import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { rightToLeftPage } from '../fixtures/direction.js';
import { expectVisuallyHidden } from '../fixtures/visually-hidden.js';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries, formOnPage, requiredMessage } from '../fixtures/form.js';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { textsOf } from '../fixtures/element-texts.js';
import { strokeLength } from '../fixtures/svg.js';
import { forceColors, resolvedColor, systemColors } from '../fixtures/system-colors.js';
import { expectHeadingTokens } from '../fixtures/tokens.js';
import { Wizard, type WizardProps } from '#lib';
import { labelPanel } from '../fixtures/labelled-snippets.js';
import { signUpSteps } from '../fixtures/sign-up-steps.js';
import WizardFixture from '../fixtures/WizardFixture.svelte';

type FixtureProps = ComponentProps<typeof WizardFixture>;

async function setup(props: FixtureProps = {}) {
	const { form, onsubmit } = formOnPage();
	const onchange = vi.fn();
	const result = await render(WizardFixture, { target: form, props: { onchange, ...props } });
	// A step's heading, and so its group, reads its position after its label: "Plan step 2 of 3".
	const named = (name: string) => new RegExp(`^${name} step \\d of \\d$`);
	const step = (name: string) => page.getByRole('group', { name: named(name) });
	const heading = (name: string) => page.getByRole('heading', { name: named(name) });
	const button = (name: string) => page.getByRole('button', { name, exact: true });
	const email = page.getByRole('textbox', { name: 'Email' });
	const listItems = () => page.getByRole('listitem').elements();
	const marker = (index: number) => listItems()[index].querySelector('.marker')!;
	return { ...result, form, onsubmit, onchange, step, heading, button, email, listItems, marker };
}

type Setup = Awaited<ReturnType<typeof setup>>;

async function expectCurrent({ step }: Setup, name: string) {
	await expect.element(step(name)).toBeVisible();
	expect(page.getByRole('group').all()).toHaveLength(1);
	const root = page.getByRole('list').element().parentElement!;
	const current = root.querySelectorAll('[aria-current]');
	expect(current).toHaveLength(1);
	expect(current[0].getAttribute('aria-current')).toBe('step');
	expect(current[0].textContent).toContain(name);
}

async function fillAccount({ email }: Setup) {
	await userEvent.fill(email, 'ada@example.com');
}

describe('Wizard', () => {
	it('lists every step in order and shows the first, named by its heading', async () => {
		const context = await setup();

		const list = page.getByRole('list').element();
		expect(list.localName).toBe('ol');
		expect(textsOf(context.listItems())).toEqual(['1 Account', '2 Plan', '3 Review']);
		await expectCurrent(context, 'Account');
		await expect.element(context.heading('Account')).toHaveAttribute('tabindex', '-1');
		expect(context.heading('Account').element().localName).toBe('h2');
		expect(context.step('Account').element().localName).toBe('fieldset');
	});

	it('reads each step’s position after its heading, without showing it', async () => {
		const context = await setup({ value: 'plan' });

		await expect.element(context.step('Plan')).toHaveAccessibleName('Plan step 2 of 3');
		await expect.element(context.heading('Plan')).toHaveAccessibleName('Plan step 2 of 3');
		expectVisuallyHidden(
			page.getByText('step 2 of 3').element(),
			context.heading('Plan').element()
		);
	});

	it('hides the step numbers from assistive technology', async () => {
		const context = await setup();

		const markers = context.listItems().map((item) => item.querySelector('.marker'));
		expect(markers.map((marker) => marker?.getAttribute('aria-hidden'))).toEqual([
			'true',
			'true',
			'true'
		]);
	});

	it('starts on the step the value names', async () => {
		const context = await setup({ value: 'plan' });

		await expectCurrent(context, 'Plan');
	});

	it('starts on the first step when the value names none', async () => {
		const context = await setup({ value: 'missing' });

		await expectCurrent(context, 'Account');
	});

	it('takes no focus and calls no onchange when it renders or the value changes', async () => {
		const context = await setup();

		await context.rerender({ value: 'plan' });

		await expectCurrent(context, 'Plan');
		expect(document.activeElement).toBe(document.body);
		expect(context.onchange).not.toHaveBeenCalled();
	});

	it('stays on a step with an invalid field, focusing it and reporting nothing', async () => {
		const context = await setup();

		await context.button('Next').click();

		await expectCurrent(context, 'Account');
		await expect.element(context.email).toHaveFocus();
		expect(context.onchange).not.toHaveBeenCalled();
		expect(context.onsubmit).not.toHaveBeenCalled();
		// Firefox would leave the field's message up once the form is gone, eating later clicks.
		context.email.element().blur();
	});

	it('moves on once the step is valid, focusing the next step’s heading', async () => {
		const context = await setup();
		await fillAccount(context);

		await context.button('Next').click();

		await expectCurrent(context, 'Plan');
		await expect.element(context.heading('Plan')).toHaveFocus();
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith('plan');
		expect(context.onsubmit).not.toHaveBeenCalled();
	});

	it('checks only the current step before moving on', async () => {
		// Account's required email is left empty, so moving on from Plan shows only Plan is checked.
		const context = await setup({ value: 'plan' });

		await context.button('Next').click();

		await expectCurrent(context, 'Review');
	});

	it('moves on when Enter is pressed in a field, without submitting', async () => {
		const context = await setup();
		await fillAccount(context);

		await userEvent.keyboard('{Enter}');

		await expectCurrent(context, 'Plan');
		await expect.element(context.heading('Plan')).toHaveFocus();
		expect(context.onsubmit).not.toHaveBeenCalled();
	});

	it('stays when Enter is pressed in an invalid field', async () => {
		const context = await setup();
		await userEvent.click(context.email);

		await userEvent.keyboard('{Enter}');

		await expectCurrent(context, 'Account');
		await expect.element(context.email).toHaveFocus();
		expect(context.onsubmit).not.toHaveBeenCalled();
		// Firefox would leave the field's message up once the form is gone, eating later clicks.
		context.email.element().blur();
	});

	it('shows the error of a control that reports its own when moving on is refused', async () => {
		const context = await setup({ value: 'plan', requiredPlan: true });
		const plan = page.getByRole('combobox', { name: 'Plan' });

		await context.button('Next').click();

		await expectCurrent(context, 'Plan');
		await expect.element(plan).toHaveFocus();
		await expect.element(plan).toHaveAccessibleDescription(requiredMessage());
	});

	it('fires invalid on every invalid field, so a control reporting its own shows its error', async () => {
		const context = await setup({ value: 'plan', requiredPlan: true, requiredCoupon: true });
		const coupon = page.getByRole('textbox', { name: 'Coupon' });
		const plan = page.getByRole('combobox', { name: 'Plan' });

		await context.button('Next').click();

		await expectCurrent(context, 'Plan');
		await expect.element(coupon).toHaveFocus();
		await expect.element(plan).toHaveAccessibleDescription(requiredMessage());
		// Firefox would leave the field's message up once the form is gone, eating later clicks.
		coupon.element().blur();
	});

	it('has no Back button on the first step', async () => {
		const context = await setup();

		await expect.element(context.button('Back')).not.toBeInTheDocument();
	});

	it('goes back without checking the step it leaves, focusing the previous step’s heading', async () => {
		const context = await setup({ value: 'plan', requiredPlan: true });

		await context.button('Back').click();

		await expectCurrent(context, 'Account');
		await expect.element(context.heading('Account')).toHaveFocus();
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith('account');
	});

	it('makes each step before the current one a button that returns to it', async () => {
		const context = await setup({ value: 'review' });
		const plan = context.button('Plan completed');

		await expect.element(plan).toHaveAttribute('type', 'button');
		expect(plan.element().localName).toBe('button');
		expect(context.listItems()[2].querySelector('button')).toBeNull();

		await plan.click();

		await expectCurrent(context, 'Plan');
		await expect.element(context.heading('Plan')).toHaveFocus();
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith('plan');
		expect(context.listItems()[1].querySelector('button')).toBeNull();
	});

	it('reads the completed label after each finished step’s name, without showing it', async () => {
		const context = await setup({ value: 'review', completedLabel: 'done' });

		await expect.element(context.button('Account done')).toBeVisible();
		await expect.element(context.button('Plan done')).toBeVisible();
		expectVisuallyHidden(
			page.getByText('done').first().element(),
			context.button('Account done').element()
		);
	});

	it('marks a finished step with a check in place of its number, and names it completed', async () => {
		const context = await setup();
		const before = context.marker(0).innerHTML;
		expect(strokeLength(context.marker(0))).toBe(0);
		await fillAccount(context);

		await context.button('Next').click();

		await expect.element(context.button('Account completed')).toBeVisible();
		expect(context.marker(0).innerHTML).not.toBe(before);
		expect(strokeLength(context.marker(0))).toBeGreaterThan(0);
		expect(context.marker(0).textContent.trim()).toBe('');
	});

	it('labels the last step’s button with the finish label, and the others with next', async () => {
		const context = await setup({ value: 'review' });
		const finish = context.button('Create account');

		await expect.element(finish).toHaveAttribute('type', 'submit');
		await expect.element(context.button('Next')).not.toBeInTheDocument();
		await expect.element(context.button('Back')).toHaveAttribute('type', 'button');
	});

	it('submits every step’s fields from the last step once all are valid', async () => {
		const context = await setup();
		await fillAccount(context);
		await userEvent.fill(page.getByRole('textbox', { name: 'Nickname' }), 'Ada');
		await context.button('Next').click();
		await context.button('Next').click();

		await context.button('Create account').click();

		expect(context.onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		expect(formEntries(context.form)).toEqual([
			['email', 'ada@example.com'],
			['nickname', 'Ada'],
			['plan', '']
		]);
	});

	it('returns from the last step to the first with an invalid field instead of submitting', async () => {
		const context = await setup({ value: 'review' });

		await context.button('Create account').click();

		await expectCurrent(context, 'Account');
		await expect.element(context.email).toHaveFocus();
		expect(context.onchange).toHaveBeenCalledExactlyOnceWith('account');
		expect(context.onsubmit).not.toHaveBeenCalled();
		// Firefox would leave the field's message up once the form is gone, eating later clicks.
		context.email.element().blur();
	});

	it('returns from the last step to the first of several with an invalid field', async () => {
		const context = await setup({ value: 'review', requiredPlan: true });

		await context.button('Create account').click();

		await expectCurrent(context, 'Account');
		await expect.element(context.email).toHaveFocus();
		expect(context.onsubmit).not.toHaveBeenCalled();
		// Firefox would leave the field's message up once the form is gone, eating later clicks.
		context.email.element().blur();
	});

	it('updates a bound value as the step changes', async () => {
		const bound = $state<{ value?: string }>({ value: 'plan' });
		const { form } = formOnPage();
		await render(WizardFixture, {
			target: form,
			props: {
				get value() {
					return bound.value;
				},
				set value(next) {
					bound.value = next;
				}
			}
		});

		await page.getByRole('button', { name: 'Next', exact: true }).click();

		expect(bound.value).toBe('review');
	});

	it('puts the heading at the level given', async () => {
		const context = await setup({ headingLevel: 4 });

		expect(context.heading('Account').element().localName).toBe('h4');
	});

	it('sets each heading in the heading tokens', async () => {
		const context = await setup();

		expectHeadingTokens(context.heading('Account').element());
	});

	it('leaves the heading out of the tab order', async () => {
		const context = await setup();

		await focusByTab(context.email);
	});

	it('puts other attributes and the ref on the root, merging the class', async () => {
		const props = $state<Partial<WizardProps>>({});
		await render(Wizard, {
			props: {
				steps: signUpSteps,
				previousLabel: 'Back',
				nextLabel: 'Next',
				finishLabel: 'Create account',
				completedLabel: 'completed',
				stepLabel: (position: number, count: number) => `${position} of ${count}`,
				panel: labelPanel,
				class: 'sign-up',
				'aria-label': 'Sign up',
				'data-test': 'wizard',
				get ref() {
					return props.ref;
				},
				set ref(element) {
					props.ref = element;
				}
			}
		});

		const root = page.getByRole('list').element().parentElement!;
		expect([...root.classList]).toEqual(expect.arrayContaining(['wizard', 'sign-up']));
		expect(root.getAttribute('aria-label')).toBe('Sign up');
		expect(root.getAttribute('data-test')).toBe('wizard');
		expect(props.ref).toBe(root);
		expect(page.getByRole('group', { name: 'Account 1 of 3' }).element().parentElement).toBe(root);
	});

	it('marks the current step in the accent color', async () => {
		overrideAccent();
		const context = await setup();

		expect(getComputedStyle(context.marker(0)).backgroundColor).toBe(
			resolvedColor('oklch(50% 0.2 140)')
		);
	});

	it('marks a finished step in the accent color', async () => {
		overrideAccent();
		const context = await setup({ value: 'review' });

		const style = getComputedStyle(context.marker(0));
		const accent = resolvedColor('oklch(50% 0.2 140)');
		expect([style.color, style.borderColor]).toEqual([accent, accent]);
	});

	it('tints a finished step’s button with the accent on hover, and rings it on focus', async () => {
		overrideAccent();
		const context = await setup({ value: 'review' });
		const plan = context.button('Plan completed');

		await expectAccentHoverTint(plan);
		await focusByTab(context.button('Account completed'));
		await userEvent.tab();

		await expect.element(plan).toHaveFocus();
		expectAccentFocusRing(plan.element());
	});

	it('rings the heading the keyboard moves focus to', async () => {
		overrideAccent();
		const context = await setup();
		await fillAccount(context);

		await userEvent.keyboard('{Enter}');

		await expect.element(context.heading('Plan')).toHaveFocus();
		expectAccentFocusRing(context.heading('Plan').element());
	});

	it('keeps the current step’s marker visible with forced colors', async () => {
		const context = await setup();
		await forceColors();

		const style = getComputedStyle(context.marker(0));
		const [selected, selectedText] = systemColors('SelectedItem', 'SelectedItemText');
		expect([style.backgroundColor, style.borderColor, style.color]).toEqual([
			selected,
			selected,
			selectedText
		]);
	});

	it('keeps a solid border round the other steps’ markers with forced colors', async () => {
		const context = await setup();
		await forceColors();

		const style = getComputedStyle(context.marker(1));
		expect(style.borderStyle).toBe('solid');
		expect(parseFloat(style.borderWidth)).toBeGreaterThan(0);
	});

	it('keeps a solid border round a finished step’s marker with forced colors', async () => {
		const context = await setup({ value: 'review' });
		await forceColors();

		const style = getComputedStyle(context.marker(0));
		expect(style.borderStyle).toBe('solid');
		expect(parseFloat(style.borderWidth)).toBeGreaterThan(0);
	});

	// WebKit's emulation matches the forced-colors query but never replaces author colors.
	it.skipIf(server.browser === 'webkit')(
		'lets the browser force a finished step’s marker and check to its button’s text color',
		async () => {
			const context = await setup({ value: 'review' });
			await forceColors();

			const style = getComputedStyle(context.marker(0));
			const [buttonText] = systemColors('ButtonText');
			expect([style.color, style.borderColor]).toEqual([buttonText, buttonText]);
		}
	);

	// WebKit's emulation matches the forced-colors query but never replaces author colors.
	it.skipIf(server.browser === 'webkit')(
		'lets the browser force the other steps’ marker borders',
		async () => {
			const context = await setup();
			await forceColors();

			const [canvasText] = systemColors('CanvasText');
			expect(getComputedStyle(context.marker(1)).borderColor).toBe(canvasText);
		}
	);

	/** The padding a finished step's button leaves before its marker and after its label. */
	function stepButtonInsets(context: Setup, direction: 'ltr' | 'rtl') {
		const button = context.button('Plan completed').element().getBoundingClientRect();
		const marker = context.marker(1).getBoundingClientRect();
		const label = context.listItems()[1].querySelector('.step-label')!.getBoundingClientRect();
		return direction === 'ltr'
			? { start: marker.left - button.left, end: button.right - label.right }
			: { start: button.right - marker.right, end: label.left - button.left };
	}

	it('lays out right to left: marker right of its label, Back at the right', async () => {
		rightToLeftPage();
		const context = await setup({ value: 'review' });

		const insets = stepButtonInsets(context, 'rtl');
		expect(insets.start).toBeLessThan(insets.end);
		const marker = context.marker(2).getBoundingClientRect();
		const label = context.listItems()[2].querySelector('.step-label')!.getBoundingClientRect();
		expect(marker.left).toBeGreaterThan(label.right);
		const back = context.button('Back').element().getBoundingClientRect();
		const finish = context.button('Create account').element().getBoundingClientRect();
		expect(back.left).toBeGreaterThan(finish.right);
	});

	it('lays out left to right: marker left of its label, Back at the left', async () => {
		const context = await setup({ value: 'review' });

		const insets = stepButtonInsets(context, 'ltr');
		expect(insets.start).toBeLessThan(insets.end);
		const marker = context.marker(2).getBoundingClientRect();
		const label = context.listItems()[2].querySelector('.step-label')!.getBoundingClientRect();
		expect(marker.right).toBeLessThan(label.left);
		const back = context.button('Back').element().getBoundingClientRect();
		const finish = context.button('Create account').element().getBoundingClientRect();
		expect(back.right).toBeLessThan(finish.left);
	});

	it.each(['ltr', 'rtl'] as const)(
		'keeps Next at the end on the first step, with no Back before it (%s)',
		async (direction) => {
			if (direction === 'rtl') rightToLeftPage();
			const context = await setup();

			const root = page.getByRole('list').element().parentElement!.getBoundingClientRect();
			const next = context.button('Next').element().getBoundingClientRect();
			if (direction === 'ltr') expect(next.right).toBeCloseTo(root.right, 0);
			else expect(next.left).toBeCloseTo(root.left, 0);
		}
	);
});
