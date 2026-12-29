// Compatibility layer for ComfyUI frontend modules that used to be imported
// from the legacy frontend shim paths (ui / widgets / pnginfo / button and
// core extension shims).
//
// Current ComfyUI frontends expose these modules on the public
// `window.comfyAPI` bridge (the same bridge the legacy shims re-export).
// Importing the legacy shims directly triggers both browser console warnings
// and server-side deprecation logs, so this module resolves everything from
// `window.comfyAPI` and never requests the legacy paths.

const comfy = globalThis.comfyAPI ?? {};

export const app = comfy.app?.app ?? globalThis.app;
export const api = comfy.api?.api ?? globalThis.api;

export const $el = comfy.ui?.$el;
export const ComfyDialog = comfy.ui?.ComfyDialog;
export const ComfyWidgets = comfy.widgets?.ComfyWidgets;
export const ComfyButton = comfy.button?.ComfyButton;
export const importA1111 = comfy.pnginfo?.importA1111;

// Link helpers that avoid the deprecated `input.link` / `output.links` slot
// getters on newer litegraph builds, while keeping support for older ones.

function getGraphLinks(node) {
	return node?.graph?.links ?? app?.graph?.links;
}

function getLinkById(links, linkId) {
	if (linkId == null || !links) return null;
	if (typeof links.get === "function") {
		return links.get(linkId) ?? null;
	}
	return links[linkId] ?? null;
}

export function getInputLink(node, slot) {
	const input = node?.inputs?.[slot];
	if (!input) return null;
	if (typeof node.getInputLink === "function") {
		// Newer litegraph requires the node to be attached to a graph to resolve links.
		if (!node.graph) return null;
		try {
			return node.getInputLink(slot) ?? null;
		} catch (e) {
			return null;
		}
	}
	return getLinkById(getGraphLinks(node), input.link);
}

export function isInputConnected(node, slot) {
	const input = node?.inputs?.[slot];
	if (!input) return false;
	if (typeof node.isInputConnected === "function") {
		try {
			return !!node.isInputConnected(slot);
		} catch (e) {
			return false;
		}
	}
	return !!input.link;
}

export function getOutputLinks(node, slot) {
	const output = node?.outputs?.[slot];
	if (!output) return [];
	const links = getGraphLinks(node);
	// Newer litegraph stores links in the graph link store (a Map-like).
	if (links && typeof links.values === "function") {
		const result = [];
		for (const link of links.values()) {
			if (link && link.origin_id === node.id && link.origin_slot === slot) {
				result.push(link);
			}
		}
		return result;
	}
	const ids = output.links ?? [];
	return Array.from(ids, (id) => getLinkById(links, id)).filter(Boolean);
}
