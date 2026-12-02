/** @vitest-environment jsdom */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const math = vi.hoisted(() => ({ ready: false, loads: 0 }));

vi.mock("obsidian", () => ({
	setIcon() {},
	// Obsidian's renderMath throws until MathJax has loaded, as it does at startup.
	renderMath(source: string) {
		if (!math.ready) throw new TypeError("MathJax.tex2chtml is not a function");
		const el = document.createElement("mjx-container");
		el.textContent = `[${source}]`;
		return el;
	},
	async finishRenderMath() {},
	async loadMathJax() {
		math.loads++;
		math.ready = true;
	},
}));

import { renderQuote } from "../src/aside";

beforeAll(() => {
	const proto = HTMLElement.prototype as unknown as Record<string, Function>;
	proto.setText = function setText(this: HTMLElement, text: string) {
		this.textContent = text;
	};
	proto.appendText = function appendText(this: HTMLElement, text: string) {
		this.append(text);
	};
});

beforeEach(() => {
	math.ready = false;
	math.loads = 0;
});

describe("renderQuote", () => {
	it("does not throw before MathJax has loaded, and typesets once it has", async () => {
		const el = document.createElement("div");
		expect(() => renderQuote(el, "the rank-$k$ approximation $A_{(k)}$")).not.toThrow();
		expect(el.textContent).toBe("the rank-$k$ approximation $A_{(k)}$");
		await vi.waitFor(() => expect(el.textContent).toBe("the rank-[k] approximation [A_{(k)}]"));
		expect(math.loads).toBe(1);
	});

	it("typesets straight away when MathJax is ready", () => {
		math.ready = true;
		const el = document.createElement("div");
		renderQuote(el, "$x_1 + x_2$ equals $t$");
		expect(el.textContent).toBe("[x_1 + x_2] equals [t]");
		expect(math.loads).toBe(0);
	});
});
