import { $el, app, api } from "./common/compat.js";

const id = "pysssss.ShowImageOnMenu";
const ext = {
	name: id,
	async setup(app) {
		let enabled = true;
		let nodeId = null;
		const img = $el("img", {
			style: {
				width: "100%",
				height: "150px",
				objectFit: "contain",
			},
		});
		const link = $el(
			"a",
			{
				style: {
					width: "100%",
					height: "150px",
					marginTop: "10px",
					order: 100, // Place this item last (until someone else has a higher order)
					display: "none",
				},
				href: "#",
				onclick: (e) => {
					e.stopPropagation();
					e.preventDefault();
					const node = app.graph.getNodeById(nodeId);
					if (!node) return;
					app.canvas.centerOnNode(node);
					app.canvas.setZoom(1);
				},
			},
			[img]
		);

		app.ui.menuContainer.append(link);

		let currentBlobUrl = null;
		let lastBlob = null;
		const show = (src, node) => {
			img.src = src;
			nodeId = Number(node);
			link.style.display = "unset";
		};
		const showBlob = (blob) => {
			if (!enabled || !(blob instanceof Blob) || blob === lastBlob) return;
			lastBlob = blob;
			if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
			currentBlobUrl = URL.createObjectURL(blob);
			show(currentBlobUrl, app.runningNodeId);
		};

		api.addEventListener("executed", ({ detail }) => {
			if (!enabled) return;
			const images = detail?.output?.images;
			if (!images || !images.length) return;
			const format = app.getPreviewFormatParam();
			const src = [
				`./view?filename=${encodeURIComponent(images[0].filename)}`,
				`type=${images[0].type}`,
				`subfolder=${encodeURIComponent(images[0].subfolder)}`,
				`t=${+new Date()}${format}`,].join('&');
			currentBlobUrl = null;
			show(src, detail.node);
		});

		// Newer frontends emit `b_preview_with_metadata` (detail.blob) and re-emit the
		// deprecated `b_preview` event with the same Blob. Only subscribe to the legacy
		// event when the frontend/server does not support preview metadata.
		api.addEventListener("b_preview_with_metadata", ({ detail }) => showBlob(detail?.blob));

		const supportsPreviewMetadata = () => {
			if (typeof api.serverSupportsFeature === "function") {
				try {
					return api.serverSupportsFeature("supports_preview_metadata") === true;
				} catch (error) {}
			}
			return false;
		};
		let legacyPreviewRegistered = false;
		const registerLegacyPreview = () => {
			if (legacyPreviewRegistered) return;
			legacyPreviewRegistered = true;
			if (supportsPreviewMetadata()) return;
			api.addEventListener("b_preview", ({ detail }) => showBlob(detail));
		};
		if (typeof api.serverSupportsFeature !== "function") {
			// Older frontends have no `b_preview_with_metadata` event at all.
			registerLegacyPreview();
		} else {
			// Server feature flags may still be in flight during setup; wait for them
			// (or a short timeout) before deciding to use the legacy event.
			let decided = false;
			const decide = () => {
				if (decided) return;
				decided = true;
				api.removeEventListener?.("feature_flags", decide);
				registerLegacyPreview();
			};
			api.addEventListener("feature_flags", decide);
			setTimeout(decide, 2000);
		}

		app.ui.settings.addSetting({
			id,
			name: "🐍 Show Image On Menu",
			defaultValue: true,
			type: "boolean",
			onChange(value) {
				enabled = value;

				if (!enabled) link.style.display = "none";
			},
		});
	},
};

app.registerExtension(ext);
