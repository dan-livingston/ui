import type { Plugin } from 'vite';

interface VirtualModule {
	/** The id pages import, such as `virtual:docs/tokens`. */
	id: string;
	/** Whether a change to `file` changes the module, so the dev server reloads it. */
	dependsOn: (file: string) => boolean;
	load: () => string | Promise<string>;
}

/** A plugin serving a generated module that the dev server regenerates when its sources change. */
export function virtualModule(name: string, { id, dependsOn, load }: VirtualModule): Plugin {
	const resolvedId = '\0' + id;
	return {
		name,
		resolveId(source) {
			if (source === id) return resolvedId;
		},
		load(loadId) {
			if (loadId === resolvedId) return load();
		},
		hotUpdate({ file, modules }) {
			if (!dependsOn(file)) return;
			const graph = this.environment.moduleGraph;
			const module = graph.getModuleById(resolvedId);
			if (!module) return;
			graph.invalidateModule(module);
			return [...modules, module];
		}
	};
}
