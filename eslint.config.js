import storybook from 'eslint-plugin-storybook';
import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	ts.configs.recommendedTypeChecked,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	// Cast: eslint-plugin-storybook's rule types predate ESLint 10's RuleContext (runtime is fine).
	/** @type {import('eslint').Linter.Config[]} */ (
		/** @type {unknown} */ (storybook.configs['flat/recommended'])
	),
	{
		languageOptions: {
			parserOptions: { projectService: true },
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			// TypeScript already checks for undefined globals: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off',
			// A component's option type extends a shared one under its own public name, which an
			// alias would lose: the docs and editors would show the shared name instead.
			'@typescript-eslint/no-empty-object-type': [
				'error',
				{ allowInterfaces: 'with-single-extends' }
			]
		}
	},
	{
		// Examples are copied into apps, so they import the library as an app does.
		files: ['src/routes/**/examples/**'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							// A regex: in the gitignore-style `group`, a leading # starts a comment.
							regex: String.raw`^(#lib|\$lib|.*/lib(/|$)|@dan-livingston/ui/)`,
							message: "Import the library from '@dan-livingston/ui' in docs examples."
						}
					]
				}
			]
		}
	},
	{
		// Demos are read as apps, so they import the library as an app does.
		files: ['src/demos/**'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: String.raw`^(#lib|\$lib|.*/lib(/|$)|@dan-livingston/ui/)`,
							message: "Import the library from '@dan-livingston/ui' in demos."
						}
					]
				}
			],
			// A demo builds its links from its route's path, which the route resolves and passes in.
			'svelte/no-navigation-without-resolve': ['error', { ignoreLinks: true }]
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	}
);
