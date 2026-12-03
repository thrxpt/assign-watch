// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { MotionPreferencesProvider } from "@/components/motion-preferences";
import { SHORTCUT_KEYS } from "@/components/shortcut-kbd";
import App from "@/entrypoints/options/app";
import {
  hiddenAssignmentsStorage,
  hiddenClassesStorage,
  languageStorage,
  reduceMotionStorage,
  showUndatedAssignmentsStorage,
  timeFormatStorage,
} from "@/lib/storage";

let mounted: { container: HTMLDivElement; root: Root } | null = null;

async function renderOptions() {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mounted = { container, root };

  await act(async () => {
    root.render(
      <MotionPreferencesProvider>
        <App />
      </MotionPreferencesProvider>
    );
    await Promise.resolve();
  });

  return container;
}

function getButtonByText(container: HTMLElement, text: string) {
  return [...container.querySelectorAll("button")].find(
    (button): button is HTMLButtonElement =>
      button instanceof HTMLButtonElement && button.textContent?.trim() === text
  );
}

function getRadioByLabel(group: Element, label: string) {
  return [...group.querySelectorAll('[role="radio"]')].find(
    (radio): radio is HTMLElement =>
      radio instanceof HTMLElement && radio.textContent?.trim() === label
  );
}

function getSwitchByLabel(container: HTMLElement, labelText: string) {
  const label = [...container.querySelectorAll("label")].find(
    (item): item is HTMLLabelElement =>
      item instanceof HTMLLabelElement && item.textContent?.trim() === labelText
  );
  if (!label?.htmlFor || !label.id) {
    return null;
  }
  const hiddenInput = container.querySelector(
    `input[type="checkbox"]#${CSS.escape(label.htmlFor)}`
  );
  if (!hiddenInput) {
    return null;
  }
  const control = container.querySelector(
    `[role="switch"][aria-labelledby="${CSS.escape(label.id)}"]`
  );
  return control instanceof HTMLElement ? control : null;
}

function expectDescriptionText(
  container: HTMLElement,
  control: Element | null | undefined,
  expectedText: string
) {
  const descriptionId = control?.getAttribute("aria-describedby");
  expect(descriptionId).toBeTruthy();
  const description = descriptionId
    ? container.querySelector(`#${CSS.escape(descriptionId)}`)
    : null;
  expect(description?.textContent).toBe(expectedText);
}

beforeEach(() => {
  fakeBrowser.reset();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue({
    manifest_version: 3,
    name: "Assign Watch",
    version: "1.9.2",
  });
});

afterEach(() => {
  if (mounted) {
    act(() => mounted?.root.unmount());
    mounted = null;
  }
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Options page", () => {
  it("renders landmarks, sections, and uniform FieldDescription typography across all 6 settings", async () => {
    await languageStorage.setValue("en");
    const container = await renderOptions();

    const header = container.querySelector("header");
    const footer = container.querySelector("footer");
    expect(header).not.toBeNull();
    expect(header?.querySelector("h1")?.textContent).toBe("Assign Watch");
    expect(header?.querySelector("p")?.textContent).toBe("Settings");
    expect(header?.textContent).not.toContain("v1.9.2");
    expect(container.querySelector("main")).not.toBeNull();
    expect(footer).not.toBeNull();
    expect(footer?.querySelector(":scope > div > span")?.textContent).toBe(
      "v1.9.2"
    );

    const sectionHeadings = [
      ...container.querySelectorAll("main section h2"),
    ].map((heading) => heading.textContent?.trim());
    expect(sectionHeadings).toEqual(["General", "Assignments"]);

    const descriptions = [
      ...container.querySelectorAll('[data-slot="field-description"]'),
    ];
    expect(descriptions).toHaveLength(6);
    for (const description of descriptions) {
      expect(description.className).toContain("text-sm");
      expect(description.className).not.toContain("text-xs");
    }

    const paragraphDescriptions = [
      ...container.querySelectorAll("main p[data-slot='field-description']"),
    ];
    expect(paragraphDescriptions).toHaveLength(6);
    expect(container.querySelectorAll("main p.text-xs")).toHaveLength(0);
  });

  it("binds accessible segmented controls for language and time format and persists updates", async () => {
    await languageStorage.setValue("en");
    await timeFormatStorage.setValue("12h");
    const container = await renderOptions();

    const radioGroups = [...container.querySelectorAll('[role="radiogroup"]')];
    expect(radioGroups).toHaveLength(2);

    const [languageGroup, timeFormatGroup] = radioGroups;
    const languageLabelId = languageGroup?.getAttribute("aria-labelledby");
    expect(
      languageLabelId
        ? container.querySelector(`#${CSS.escape(languageLabelId)}`)
            ?.textContent
        : null
    ).toBe("Language");
    expectDescriptionText(
      container,
      languageGroup,
      "Choose your preferred display language."
    );

    const timeLabelId = timeFormatGroup?.getAttribute("aria-labelledby");
    expect(
      timeLabelId
        ? container.querySelector(`#${CSS.escape(timeLabelId)}`)?.textContent
        : null
    ).toBe("Time format");
    expectDescriptionText(
      container,
      timeFormatGroup,
      "Choose how times are displayed."
    );

    expect(
      getRadioByLabel(languageGroup, "English")?.getAttribute("aria-checked")
    ).toBe("true");
    expect(
      getRadioByLabel(timeFormatGroup, "12-hour")?.getAttribute("aria-checked")
    ).toBe("true");

    await act(async () => {
      getRadioByLabel(timeFormatGroup, "24-hour")?.click();
      await Promise.resolve();
    });
    expect(await timeFormatStorage.getValue()).toBe("24h");
    expect(
      getRadioByLabel(timeFormatGroup, "24-hour")?.getAttribute("aria-checked")
    ).toBe("true");

    await act(async () => {
      getRadioByLabel(languageGroup, "ไทย")?.click();
      await Promise.resolve();
    });
    expect(await languageStorage.getValue()).toBe("th");
    expect(document.documentElement.lang).toBe("th");
    expect(document.title).toBe("Assign Watch - การตั้งค่า");

    const thaiHeadings = [...container.querySelectorAll("main section h2")].map(
      (heading) => heading.textContent?.trim()
    );
    expect(thaiHeadings).toEqual(["ทั่วไป", "รายการงาน"]);
  });

  it("associates switches with labels and descriptions and persists toggles", async () => {
    await languageStorage.setValue("en");
    await reduceMotionStorage.setValue(false);
    await showUndatedAssignmentsStorage.setValue(false);
    const container = await renderOptions();

    const reduceMotionSwitch = getSwitchByLabel(container, "Reduce motion");
    expect(reduceMotionSwitch).not.toBeNull();
    expect(reduceMotionSwitch?.getAttribute("aria-checked")).toBe("false");
    expectDescriptionText(
      container,
      reduceMotionSwitch,
      "Minimize animations and transitions across the interface."
    );

    const undatedSwitch = getSwitchByLabel(
      container,
      "Show assignments without a due date"
    );
    expect(undatedSwitch).not.toBeNull();
    expect(undatedSwitch?.getAttribute("aria-checked")).toBe("false");
    expectDescriptionText(
      container,
      undatedSwitch,
      "Include these assignments in your to-do list."
    );

    await act(async () => {
      reduceMotionSwitch?.click();
      await Promise.resolve();
    });
    expect(await reduceMotionStorage.getValue()).toBe(true);
    expect(reduceMotionSwitch?.getAttribute("aria-checked")).toBe("true");

    await act(async () => {
      undatedSwitch?.click();
      await Promise.resolve();
    });
    expect(await showUndatedAssignmentsStorage.getValue()).toBe(true);
    expect(undatedSwitch?.getAttribute("aria-checked")).toBe("true");
  });

  it("renders the keyboard shortcut inline with an accessible label", async () => {
    await languageStorage.setValue("en");
    const container = await renderOptions();

    const kbdGroup = container.querySelector('[data-slot="kbd-group"]');
    expect(kbdGroup).not.toBeNull();
    expect(kbdGroup?.getAttribute("aria-label")).toBe(
      `Shortcut: ${SHORTCUT_KEYS.join(" + ")}`
    );
    const keys = [
      ...(kbdGroup?.querySelectorAll('[data-slot="kbd"]') ?? []),
    ].map((key) => key.textContent);
    expect(keys).toEqual(SHORTCUT_KEYS);
  });

  it("disables restore when no items are hidden and hides the badge", async () => {
    await languageStorage.setValue("en");
    const container = await renderOptions();

    const restoreButton = getButtonByText(container, "Restore all");
    expect(restoreButton?.disabled).toBe(true);
    expectDescriptionText(
      container,
      restoreButton,
      "Restore all hidden classes and assignments."
    );

    const hiddenItemsLabel = [
      ...container.querySelectorAll('[data-slot="field-label"]'),
    ].find((node) => node.textContent?.includes("Hidden items"));
    expect(hiddenItemsLabel?.textContent?.trim()).toBe("Hidden items");
  });

  it("shows hidden count badge, clears storages on restore, and resets restored feedback cleanly", async () => {
    vi.useFakeTimers();
    await languageStorage.setValue("en");
    await hiddenClassesStorage.setValue([101, 102]);
    await hiddenAssignmentsStorage.setValue([9001]);

    const container = await renderOptions();

    const hiddenItemsTitle = [
      ...container.querySelectorAll('[data-slot="field-label"]'),
    ].find((node) => node.textContent?.includes("Hidden items"));
    expect(hiddenItemsTitle?.textContent?.trim()).toBe("Hidden items3");

    const restoreButton = getButtonByText(container, "Restore all");
    expect(restoreButton?.disabled).toBe(false);

    await act(async () => {
      restoreButton?.click();
      await Promise.resolve();
    });

    expect(await hiddenClassesStorage.getValue()).toEqual([]);
    expect(await hiddenAssignmentsStorage.getValue()).toEqual([]);
    expect(hiddenItemsTitle?.textContent?.trim()).toBe("Hidden items");
    expect(getButtonByText(container, "Restored!")?.disabled).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    const revertedButton = getButtonByText(container, "Restore all");
    expect(revertedButton?.disabled).toBe(true);

    // Clicking again after seeding and unmounting mid-timer must not throw.
    await act(async () => {
      await hiddenClassesStorage.setValue([201]);
      await Promise.resolve();
    });
    const enabledAgain = getButtonByText(container, "Restore all");
    expect(enabledAgain?.disabled).toBe(false);

    await act(async () => {
      enabledAgain?.click();
      await Promise.resolve();
    });
    act(() => {
      mounted?.root.unmount();
      mounted = null;
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
  });
});
