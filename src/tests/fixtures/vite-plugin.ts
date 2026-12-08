import type { Plugin } from 'vite';

type Hook = (this: unknown, ...args: unknown[]) => unknown;

/** Calls a plugin's hook, which Vite types as a function or an object, with `context` as `this`. */
export const call = (hook: unknown, context: unknown, ...args: unknown[]) =>
	(hook as Hook).call(context, ...args);

/** What a virtual module plugin serves for `id`, evaluated as JSON from its `export default`. */
export async function loadVirtual(plugin: Plugin, id: string): Promise<unknown> {
	const resolved = (await call(plugin.resolveId, {}, id, undefined, {})) as string;
	const code = (await call(plugin.load, {}, resolved)) as string;
	return JSON.parse(code.replace(/^export default /, '').replace(/;$/, ''));
}

/**
 * Whether a change to `file` makes the plugin reload its module in the dev server, checked by
 * calling its `hotUpdate` hook with a module graph that holds the module.
 */
export function hot(plugin: Plugin, id: string, file: string): boolean {
	const module = { id: '\0' + id };
	const invalidated: unknown[] = [];
	const environment = {
		moduleGraph: {
			getModuleById: (moduleId: string) => (moduleId === module.id ? module : undefined),
			invalidateModule: (invalidatedModule: unknown) => invalidated.push(invalidatedModule)
		}
	};
	// What Vite already updates for the change, which the plugin must pass on.
	const changed = { id: file };
	const result = call(plugin.hotUpdate, { environment }, { file, modules: [changed] }) as
		unknown[] | undefined;
	const reloads = result?.includes(module) ?? false;
	if (reloads && !result?.includes(changed)) throw new Error('Dropped the modules Vite updates');
	if (reloads !== invalidated.includes(module)) throw new Error('Returned and invalidated differ');
	return reloads;
}
