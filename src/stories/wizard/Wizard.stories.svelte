<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Select, TextField, Wizard, type WizardStep } from '#lib';
	import preview from '../../../.storybook/preview';

	const steps: WizardStep[] = [
		{ value: 'account', label: 'Account' },
		{ value: 'plan', label: 'Plan' },
		{ value: 'review', label: 'Review' }
	];

	const arabicSteps: WizardStep[] = [
		{ value: 'account', label: 'الحساب' },
		{ value: 'plan', label: 'الخطة' },
		{ value: 'review', label: 'المراجعة' }
	];

	const manySteps: WizardStep[] = [
		{ value: 'account', label: 'Account' },
		{ value: 'organization', label: 'Organization and billing contact' },
		{ value: 'plan', label: 'Plan' },
		{ value: 'members', label: 'Invite the members of your team' },
		{ value: 'integrations', label: 'Integrations' },
		{ value: 'notifications', label: 'Notification preferences' },
		{ value: 'review', label: 'Review' }
	];

	async function pressNextEmpty({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
		await expect(canvas.getByRole('textbox', { name: 'Email' })).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Wizard',
		component: Wizard,
		tags: ['autodocs'],
		args: {
			steps,
			previousLabel: 'Back',
			nextLabel: 'Next',
			finishLabel: 'Create account',
			completedLabel: 'completed',
			stepLabel: (position: number, count: number) => `step ${position} of ${count}`,
			panel: signUp,
			onchange: fn()
		},
		argTypes: {
			steps: { control: false },
			panel: { control: false },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			stepLabel: { control: false },
			headingLevel: { control: 'select', options: [1, 2, 3, 4, 5, 6] }
		}
	});
</script>

{#snippet signUp(step: WizardStep)}
	{#if step.value === 'account'}
		<TextField label="Email" name="email" type="email" required />
	{:else if step.value === 'plan'}
		<Select
			label="Plan"
			name="plan"
			value="pro"
			options={[
				{ value: 'free', label: 'Free' },
				{ value: 'pro', label: 'Pro' }
			]}
		/>
	{:else}
		<p>Check your details, then create your account.</p>
	{/if}
{/snippet}

{#snippet arabicSignUp(step: WizardStep)}
	{#if step.value === 'account'}
		<TextField label="البريد الإلكتروني" name="email" type="email" />
	{:else}
		<p>{step.label}</p>
	{/if}
{/snippet}

{#snippet anyStep(step: WizardStep)}
	<p>Fill in the {step.label.toLowerCase()} details.</p>
{/snippet}

<Story name="Default" />

<Story name="On a later step" args={{ value: 'review' }} />

<Story name="Invalid field" play={pressNextEmpty} />

<Story name="Many steps" args={{ steps: manySteps, value: 'members', panel: anyStep }} />

<Story
	name="Right to left"
	args={{
		steps: arabicSteps,
		value: 'plan',
		panel: arabicSignUp,
		previousLabel: 'السابق',
		nextLabel: 'التالي',
		finishLabel: 'إنشاء الحساب',
		completedLabel: 'مكتملة',
		stepLabel: (position: number, count: number) => `الخطوة ${position} من ${count}`
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Wizard {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 'plan' }}>
	{#snippet template(args)}
		<div class="brand">
			<Wizard {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: 'plan' }}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Wizard {...args} />
		</div>
	{/snippet}
</Story>
