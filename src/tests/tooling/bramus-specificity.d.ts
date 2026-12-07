// The package's `exports` map has no `types` condition, so TypeScript can't find its own declarations:
// https://github.com/bramus/specificity/issues/31
declare module '@bramus/specificity' {
	export default class Specificity {
		static calculate(selector: string): Specificity[];
		toString(): string;
	}
}
