import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { cn } from "@/lib/utils";

export interface SettingSectionProps {
  children: ReactNode;
  title: string;
}

export function SettingSection({ children, title }: SettingSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2
        className="px-1 font-medium text-muted-foreground text-sm"
        id={headingId}
      >
        {title}
      </h2>
      <FieldGroup className="gap-0 overflow-hidden rounded-xl border bg-card">
        {children}
      </FieldGroup>
    </section>
  );
}

export interface SettingRowProps {
  badge?: ReactNode;
  control: ReactNode;
  description: string;
  descriptionId: string;
  htmlFor?: string;
  icon: LucideIcon;
  orientation?: "horizontal" | "responsive";
  title: string;
  titleId?: string;
}

export function SettingRow({
  badge,
  control,
  description,
  descriptionId,
  htmlFor,
  icon: Icon,
  orientation = "responsive",
  title,
  titleId,
}: SettingRowProps) {
  const isResponsive = orientation === "responsive";

  return (
    <Field
      className={cn(
        "px-4 py-4",
        isResponsive
          ? "gap-3 @md/field-group:items-center @md/field-group:justify-between @md/field-group:gap-6"
          : "items-center justify-between gap-4"
      )}
      orientation={orientation}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div
          aria-hidden="true"
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
        >
          <Icon className="size-4" />
        </div>
        <FieldContent className="min-w-0 gap-1">
          {htmlFor ? (
            <FieldLabel className="cursor-pointer" htmlFor={htmlFor}>
              <span>{title}</span>
              {badge}
            </FieldLabel>
          ) : (
            <FieldTitle id={titleId}>
              <span>{title}</span>
              {badge}
            </FieldTitle>
          )}
          <FieldDescription id={descriptionId}>{description}</FieldDescription>
        </FieldContent>
      </div>
      <div
        className={cn(
          "flex shrink-0 items-center",
          isResponsive && "pl-11 @md/field-group:pl-0"
        )}
      >
        {control}
      </div>
    </Field>
  );
}
