import { ComfyWidgets, app } from "./common/compat.js";

// Displays input text on a node

function removeWidget(node, widget) {
	if (typeof node.removeWidget === "function") {
		node.removeWidget(widget);
	} else {
		widget.onRemove?.();
		const i = node.widgets.indexOf(widget);
		if (i !== -1) node.widgets.splice(i, 1);
	}
}

app.registerExtension({
	name: "pysssss.StringFunction",
	async beforeRegisterNodeDef(nodeType, nodeData, app) {
		if (nodeData.name === "StringFunction|pysssss") {
			const onExecuted = nodeType.prototype.onExecuted;
			nodeType.prototype.onExecuted = function (message) {
				onExecuted?.apply(this, arguments);

				if (this.widgets) {
					const pos = this.widgets.findIndex((w) => w.name === "result");
					if (pos !== -1) {
						for (const widget of this.widgets.slice(pos)) {
							removeWidget(this, widget);
						}
					}
				}

				const w = ComfyWidgets["STRING"](this, "result", ["STRING", { multiline: true }], app).widget;
				const el = w.element ?? w.inputEl;
				el.readOnly = true;
				el.style.opacity = 0.6;
				w.value = message.text;

				this.onResize?.(this.size);
			};
		}
	},
});
