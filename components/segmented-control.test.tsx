// @vitest-environment happy-dom

import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SegmentedControl } from "@/components/segmented-control";
import type { SegmentedOption } from "@/components/segmented-control";

interface RectSpec {
  left: number;
  width: number;
}

const DEFAULT_OPTIONS: readonly SegmentedOption<"auto" | "en" | "th">[] = [
  { label: "Auto", value: "auto" },
  { label: "English", value: "en" },
  { label: "ไทย", value: "th" },
];

let mounted: { container: HTMLDivElement; root: Root } | null = null;

function createDomRect(left: number, width: number, height = 32): DOMRect {
  return {
    bottom: height,
    height,
    left,
    right: left + width,
    toJSON: () => ({}),
    top: 0,
    width,
    x: left,
    y: 0,
  };
}

function mockSegmentedGeometry(
  groupSpec: RectSpec & { offsetWidth?: number },
  itemSpecs: Record<string, RectSpec>
) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function mockRect(this: HTMLElement) {
      const role = this.getAttribute("role");
      if (role === "radiogroup") {
        return createDomRect(groupSpec.left, groupSpec.width);
      }
      if (role === "radio") {
        const label = this.textContent?.trim() ?? "";
        const spec = itemSpecs[label];
        if (spec) {
          return createDomRect(spec.left, spec.width, 26);
        }
      }
      return createDomRect(0, 0, 0);
    }
  );

  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function mockOffsetWidth(this: HTMLElement) {
      if (this.getAttribute("role") === "radiogroup") {
        return groupSpec.offsetWidth ?? groupSpec.width;
      }
      return 0;
    }
  );
}

function renderControl<T extends string>(props: {
  onValueChange?: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  value: T;
}) {
  if (!mounted) {
    const container = document.createElement("div");
    document.body.append(container);
    mounted = { container, root: createRoot(container) };
  }

  const { container, root } = mounted;
  act(() => {
    root.render(
      <div>
        <span id="seg-label">Language</span>
        <SegmentedControl
          aria-labelledby="seg-label"
          onValueChange={props.onValueChange ?? vi.fn()}
          options={props.options}
          value={props.value}
        />
      </div>
    );
  });

  return container;
}

function StatefulSegmentedControl() {
  const [value, setValue] = useState<"auto" | "en" | "th">("auto");
  return (
    <div>
      <span id="seg-label">Language</span>
      <SegmentedControl
        aria-labelledby="seg-label"
        onValueChange={setValue}
        options={DEFAULT_OPTIONS}
        value={value}
      />
    </div>
  );
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  if (mounted) {
    act(() => mounted?.root.unmount());
    mounted = null;
  }
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SegmentedControl", () => {
  it("falls back to static active item styling when geometry width is zero", () => {
    const container = renderControl({
      options: DEFAULT_OPTIONS,
      value: "auto",
    });

    const group = container.querySelector<HTMLElement>('[role="radiogroup"]');
    expect(group?.dataset.indicator).toBeUndefined();

    const indicator = container.querySelector<HTMLElement>(
      '[data-slot="segmented-control-indicator"]'
    );
    expect(indicator?.style.transform).toBe("");
    expect(indicator?.style.width).toBe("");
    expect(indicator?.dataset.animate).toBeUndefined();

    const firstRadio = container.querySelector('[role="radio"]');
    expect(firstRadio?.className).toContain("data-checked:bg-background");
  });

  it("renders the indicator on initial measured mount without an entrance transition", () => {
    mockSegmentedGeometry(
      { left: 10, width: 200 },
      {
        Auto: { left: 13, width: 50 },
        English: { left: 63, width: 64 },
        ไทย: { left: 127, width: 44 },
      }
    );

    const container = renderControl({
      options: DEFAULT_OPTIONS,
      value: "auto",
    });

    const group = container.querySelector<HTMLElement>('[role="radiogroup"]');
    expect(group?.dataset.indicator).toBe("ready");

    const indicator = container.querySelector<HTMLElement>(
      '[data-slot="segmented-control-indicator"]'
    );
    expect(indicator?.style.transform).toBe("translate3d(3px, 0, 0)");
    expect(indicator?.style.width).toBe("50px");
    expect(indicator?.dataset.animate).toBeUndefined();

    const firstRadio = container.querySelector('[role="radio"]');
    expect(firstRadio?.className).toContain(
      "group-data-[indicator=ready]/segmented-control:data-checked:bg-transparent"
    );
  });

  it("animates the indicator smoothly when switching options", () => {
    mockSegmentedGeometry(
      { left: 10, width: 200 },
      {
        Auto: { left: 13, width: 50 },
        English: { left: 63, width: 64 },
        ไทย: { left: 127, width: 44 },
      }
    );

    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    mounted = { container, root };

    act(() => {
      root.render(<StatefulSegmentedControl />);
    });

    const radios = [
      ...container.querySelectorAll<HTMLElement>('[role="radio"]'),
    ];
    act(() => {
      radios[1]?.click();
    });

    const indicator = container.querySelector<HTMLElement>(
      '[data-slot="segmented-control-indicator"]'
    );
    expect(indicator?.style.transform).toBe("translate3d(53px, 0, 0)");
    expect(indicator?.style.width).toBe("64px");
    expect(indicator?.dataset.animate).toBe("true");
    expect(indicator?.className).toContain(
      "data-[animate=true]:transition-[transform,width]"
    );
    expect(indicator?.className).toContain("data-[animate=true]:duration-200");
    expect(indicator?.className).toContain("motion-reduce:transition-none");
  });

  it("snaps without animating when labels reflow while value stays unchanged", () => {
    const itemSpecs: Record<string, RectSpec> = {
      "12 ชั่วโมง": { left: 13, width: 76 },
      "12-hour": { left: 13, width: 60 },
      "24 ชั่วโมง": { left: 89, width: 76 },
      "24-hour": { left: 73, width: 60 },
    };
    mockSegmentedGeometry({ left: 10, width: 200 }, itemSpecs);

    const englishTimeOptions: readonly SegmentedOption<"12h" | "24h">[] = [
      { label: "12-hour", value: "12h" },
      { label: "24-hour", value: "24h" },
    ];
    const thaiTimeOptions: readonly SegmentedOption<"12h" | "24h">[] = [
      { label: "12 ชั่วโมง", value: "12h" },
      { label: "24 ชั่วโมง", value: "24h" },
    ];

    const container = renderControl({
      options: englishTimeOptions,
      value: "24h",
    });

    // Switch value first so data-animate="true" would remain if not cleared by label reflow.
    renderControl({
      options: englishTimeOptions,
      value: "12h",
    });
    const indicatorAfterSwitch = container.querySelector<HTMLElement>(
      '[data-slot="segmented-control-indicator"]'
    );
    expect(indicatorAfterSwitch?.dataset.animate).toBe("true");

    // Reflow labels without changing `value`: should snap cleanly.
    renderControl({
      options: thaiTimeOptions,
      value: "12h",
    });

    const indicatorAfterReflow = container.querySelector<HTMLElement>(
      '[data-slot="segmented-control-indicator"]'
    );
    expect(indicatorAfterReflow?.style.transform).toBe(
      "translate3d(3px, 0, 0)"
    );
    expect(indicatorAfterReflow?.style.width).toBe("76px");
    expect(indicatorAfterReflow?.dataset.animate).toBeUndefined();
  });

  it("preserves active transition on no-op ResizeObserver callbacks and snaps on real resize", () => {
    let resizeListener: ResizeObserverCallback | null = null;
    const disconnect = vi.fn();
    const observe = vi.fn();
    const unobserve = vi.fn();
    const observerStub: ResizeObserver = {
      disconnect,
      observe,
      unobserve,
    };

    class MockResizeObserver {
      constructor(listener: ResizeObserverCallback) {
        resizeListener = listener;
      }
      disconnect = disconnect;
      observe = observe;
      unobserve = unobserve;
    }

    vi.stubGlobal("ResizeObserver", MockResizeObserver);

    let activeWidth = 64;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function mockRect(this: HTMLElement) {
        const role = this.getAttribute("role");
        if (role === "radiogroup") {
          return createDomRect(10, 400);
        }
        if (role === "radio") {
          const label = this.textContent?.trim() ?? "";
          if (label === "Auto") {
            return createDomRect(16, 100, 26);
          }
          if (label === "English") {
            return createDomRect(116, activeWidth * 2, 26);
          }
          if (label === "ไทย") {
            return createDomRect(244, 88, 26);
          }
        }
        return createDomRect(0, 0, 0);
      }
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
      function mockOffsetWidth(this: HTMLElement) {
        return this.getAttribute("role") === "radiogroup" ? 200 : 0;
      }
    );

    const container = renderControl({
      options: DEFAULT_OPTIONS,
      value: "auto",
    });

    expect(observe).toHaveBeenCalledTimes(1);

    renderControl({
      options: DEFAULT_OPTIONS,
      value: "en",
    });

    const indicator = container.querySelector<HTMLElement>(
      '[data-slot="segmented-control-indicator"]'
    );
    expect(indicator?.style.transform).toBe("translate3d(53px, 0, 0)");
    expect(indicator?.style.width).toBe("64px");
    expect(indicator?.dataset.animate).toBe("true");

    // Same geometry on ResizeObserver callback should keep active transition intact.
    act(() => {
      resizeListener?.([], observerStub);
    });
    expect(indicator?.dataset.animate).toBe("true");

    // Changed geometry on ResizeObserver callback should snap without animating.
    activeWidth = 80;
    act(() => {
      resizeListener?.([], observerStub);
    });
    expect(indicator?.style.width).toBe("80px");
    expect(indicator?.dataset.animate).toBeUndefined();

    act(() => {
      mounted?.root.unmount();
      mounted = null;
    });
    expect(observe).toHaveBeenCalledTimes(2);
    expect(disconnect).toHaveBeenCalledTimes(2);
  });
});
