// @vitest-environment happy-dom

import type { ComponentProps, ReactNode } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AssignmentDialog } from "@/components/assignment-dialog";
import { formatDate, formatDateRelative, formatTime } from "@/lib/date";
import { translate } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import { DEFAULT_FILTERS, DEFAULT_SORT } from "@/lib/preferences";

function Slot({ children }: { children?: ReactNode }) {
  return <div>{children}</div>;
}

vi.mock("@/components/ui/scroll-area", () => ({
  ScrollArea: Slot,
}));
vi.mock("@/components/hidden-items-manager", () => ({
  HiddenItemsManager: () => null,
}));
vi.mock("@/components/assignment-filters", () => ({
  AssignmentFilters: () => null,
}));
vi.mock("@/components/assignment-sort", () => ({
  AssignmentSort: () => null,
}));
vi.mock("@/components/assignment-group", () => ({
  AssignmentGroup: () => null,
}));
vi.mock("@/components/dialog-tips", () => ({
  DialogTips: () => null,
}));
vi.mock("@/components/manual-due-date-editor", () => ({
  ManualDueDateProvider: Slot,
}));
vi.mock("@/components/motion-preferences", () => ({
  useMotionPreferences: () => ({
    reduceMotion: false,
    setReduceMotion: vi.fn(),
  }),
}));
vi.mock("@/lib/use-i18n", () => ({
  useI18n: () => ({
    formatDate: (date: Date, formatStr: string) =>
      formatDate(date, formatStr, "en"),
    formatDateRelative: (date: Date) => formatDateRelative(date, "en"),
    t: (key: TranslationKey, substitutions?: Record<string, string | number>) =>
      translate(key, "en", substitutions),
  }),
}));
vi.mock("@/lib/use-time-format", () => ({
  useTimeFormat: () => ({
    formatTime: (date: Date) => formatTime(date, "12h"),
    setTimeFormat: vi.fn(),
    timeFormat: "12h" as const,
  }),
}));

function buildProps(
  overrides: Partial<ComponentProps<typeof AssignmentDialog>> = {}
): ComponentProps<typeof AssignmentDialog> {
  return {
    allAssignments: [],
    allClassInfo: [],
    calendarItems: [],
    enrollment: "known",
    filters: DEFAULT_FILTERS,
    groupState: { groupBy: "class" },
    hasFailures: false,
    hasStaleData: false,
    hiddenAssignments: [],
    hiddenClasses: [],
    isOpen: false,
    listEmptyReason: "empty",
    listItems: [],
    loadErrorProps: {
      isRateLimited: false,
      isRetrying: false,
      onRetry: vi.fn(),
      retryAt: null,
    },
    onFiltersChange: vi.fn(),
    onGroupChange: vi.fn(),
    onOpenChange: vi.fn(),
    onOpenOptions: vi.fn(),
    onSortChange: vi.fn(),
    pendingClasses: [],
    resolvedAssignments: [],
    sortState: DEFAULT_SORT,
    userId: "student-1",
    ...overrides,
  };
}

async function flushFramesAndMicrotasks() {
  await act(async () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
    await promise;
    await Promise.resolve();
  });
}

describe("AssignmentDialog shadow-root focus management", () => {
  let root: Root | null = null;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    document.body.replaceChildren();
  });

  afterEach(() => {
    if (root) {
      act(() => root?.unmount());
      root = null;
    }
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("moves focus into the dialog before aria-hidden, keeps it after rAF, and restores focus on close", async () => {
    const wrapper = document.createElement("div");
    wrapper.className = "wrapper-inner-body container-fluid";
    const trigger = document.createElement("button");
    trigger.className = "nav-link header-link";
    trigger.textContent = "Assignments ✨";
    wrapper.append(trigger);

    const shadowHost = document.createElement("assign-watch-ui");
    const shadowRoot = shadowHost.attachShadow({ mode: "open" });
    const mountTarget = document.createElement("div");
    shadowRoot.append(mountTarget);
    document.body.append(wrapper, shadowHost);

    let activeElementWhenAriaHiddenApplied: Element | null = null;
    const originalSetAttribute = wrapper.setAttribute.bind(wrapper);
    vi.spyOn(wrapper, "setAttribute").mockImplementation((name, value) => {
      if (name === "aria-hidden" && value === "true") {
        activeElementWhenAriaHiddenApplied = document.activeElement;
      }
      originalSetAttribute(name, value);
    });

    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    root = createRoot(mountTarget);
    act(() => {
      root?.render(<AssignmentDialog {...buildProps({ isOpen: false })} />);
    });

    act(() => {
      root?.render(<AssignmentDialog {...buildProps({ isOpen: true })} />);
    });

    const dialogContent = shadowRoot.querySelector<HTMLElement>(
      '[data-slot="dialog-content"]'
    );
    expect(dialogContent).not.toBeNull();
    expect(wrapper.getAttribute("aria-hidden")).toBe("true");
    expect(activeElementWhenAriaHiddenApplied).not.toBe(trigger);
    expect(shadowRoot.activeElement).toBe(dialogContent);

    await flushFramesAndMicrotasks();
    expect(shadowRoot.activeElement).toBe(dialogContent);

    act(() => {
      root?.render(<AssignmentDialog {...buildProps({ isOpen: false })} />);
    });

    await flushFramesAndMicrotasks();
    expect(shadowRoot.querySelector('[data-slot="dialog-content"]')).toBeNull();
    expect(wrapper.getAttribute("aria-hidden")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
