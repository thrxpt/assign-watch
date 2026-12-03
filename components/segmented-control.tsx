import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  label: string;
  value: T;
}

export interface SegmentedControlProps<T extends string> {
  "aria-describedby"?: string;
  "aria-labelledby": string;
  className?: string;
  onValueChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  value: T;
}

interface IndicatorGeometry {
  left: number;
  width: number;
}

export function SegmentedControl<T extends string>({
  "aria-describedby": ariaDescribedBy,
  "aria-labelledby": ariaLabelledBy,
  className,
  onValueChange,
  options,
  value,
}: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<Map<T, HTMLSpanElement>>(new Map());
  const previousValueRef = useRef(value);
  const lastGeometryRef = useRef<IndicatorGeometry | null>(null);

  const syncIndicator = useCallback(
    (animate: boolean) => {
      const group = groupRef.current;
      const indicator = indicatorRef.current;
      const activeItem = itemRefs.current.get(value);

      const resetIndicator = () => {
        if (group) {
          delete group.dataset.indicator;
        }
        if (indicator) {
          delete indicator.dataset.animate;
          indicator.style.removeProperty("transform");
          indicator.style.removeProperty("width");
        }
        lastGeometryRef.current = null;
      };

      if (!group || !indicator || !activeItem) {
        resetIndicator();
        return;
      }

      const groupRect = group.getBoundingClientRect();
      const itemRect = activeItem.getBoundingClientRect();
      if (itemRect.width <= 0) {
        resetIndicator();
        return;
      }

      const scaleX =
        group.offsetWidth > 0 ? groupRect.width / group.offsetWidth : 1;
      const left = (itemRect.left - groupRect.left) / scaleX;
      const width = itemRect.width / scaleX;

      const previous = lastGeometryRef.current;
      if (previous && previous.left === left && previous.width === width) {
        return;
      }

      if (animate && previous !== null) {
        indicator.dataset.animate = "true";
      } else {
        delete indicator.dataset.animate;
      }

      indicator.style.transform = `translate3d(${left}px, 0, 0)`;
      indicator.style.width = `${width}px`;
      group.dataset.indicator = "ready";
      lastGeometryRef.current = { left, width };
    },
    [value]
  );

  const optionsSignature = options
    .map((option) => `${option.value}\u0000${option.label}`)
    .join("\u0001");

  useLayoutEffect(() => {
    const valueChanged = previousValueRef.current !== value;
    previousValueRef.current = value;
    syncIndicator(valueChanged && optionsSignature.length > 0);
  }, [optionsSignature, syncIndicator, value]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(() => {
      syncIndicator(false);
    });
    observer.observe(group);

    return () => {
      observer.disconnect();
    };
  }, [syncIndicator]);

  return (
    <RadioGroup
      aria-describedby={ariaDescribedBy}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        "group/segmented-control relative isolate inline-flex h-8 w-fit items-center rounded-lg bg-muted p-[3px] text-muted-foreground",
        className
      )}
      onValueChange={(nextValue) => {
        const match = options.find((option) => option.value === nextValue);
        if (match) {
          onValueChange(match.value);
        }
      }}
      ref={groupRef}
      value={value}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-[3px] left-0 hidden rounded-md border border-transparent bg-background shadow-sm group-data-[indicator=ready]/segmented-control:block data-[animate=true]:transition-[transform,width] data-[animate=true]:duration-200 data-[animate=true]:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none dark:border-input dark:bg-input/30"
        data-slot="segmented-control-indicator"
        ref={indicatorRef}
      />
      {options.map((option) => (
        <Radio.Root
          className="relative inline-flex h-[calc(100%-1px)] cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-md border border-transparent px-2.5 py-0.5 font-medium text-foreground/70 text-xs transition-colors duration-200 hover:text-foreground focus-visible:border-ring focus-visible:outline-1 focus-visible:outline-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm group-data-[indicator=ready]/segmented-control:data-checked:border-transparent group-data-[indicator=ready]/segmented-control:data-checked:bg-transparent group-data-[indicator=ready]/segmented-control:data-checked:shadow-none dark:text-muted-foreground dark:hover:text-foreground dark:data-checked:border-input dark:data-checked:bg-input/30 dark:data-checked:text-foreground dark:group-data-[indicator=ready]/segmented-control:data-checked:border-transparent dark:group-data-[indicator=ready]/segmented-control:data-checked:bg-transparent"
          key={option.value}
          ref={(node) => {
            if (node) {
              itemRefs.current.set(option.value, node);
            } else {
              itemRefs.current.delete(option.value);
            }
          }}
          value={option.value}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
