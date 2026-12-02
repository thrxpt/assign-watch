import { BrushCleaning, CalendarOff, Check, EyeOff } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { SettingRow, SettingSection } from "@/components/setting-section";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  clearAllHiddenItems,
  hiddenAssignmentsStorage,
  hiddenClassesStorage,
  showUndatedAssignmentsStorage,
} from "@/lib/storage";
import { useI18n } from "@/lib/use-i18n";
import { useStorageState } from "@/lib/use-storage-state";

const RESTORED_FEEDBACK_MS = 2000;

export function AssignmentsSettingsSection() {
  const { t } = useI18n();
  const [showUndatedAssignments, setShowUndatedAssignments] = useStorageState(
    showUndatedAssignmentsStorage
  );
  const [hiddenClasses] = useStorageState(hiddenClassesStorage);
  const [hiddenAssignments] = useStorageState(hiddenAssignmentsStorage);
  const hiddenCount = hiddenClasses.length + hiddenAssignments.length;

  const undatedId = useId();
  const undatedDescriptionId = useId();
  const hiddenItemsDescriptionId = useId();

  const [cleared, setCleared] = useState(false);
  const clearedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (clearedTimerRef.current !== null) {
        clearTimeout(clearedTimerRef.current);
      }
    },
    []
  );

  const handleClearHidden = async () => {
    try {
      await clearAllHiddenItems();
      setCleared(true);
      if (clearedTimerRef.current !== null) {
        clearTimeout(clearedTimerRef.current);
      }
      clearedTimerRef.current = setTimeout(() => {
        clearedTimerRef.current = null;
        setCleared(false);
      }, RESTORED_FEEDBACK_MS);
    } catch {
      // Failed to clear hidden items in storage
    }
  };

  return (
    <SettingSection title={t("settings_assignments")}>
      <SettingRow
        control={
          <Switch
            aria-describedby={undatedDescriptionId}
            checked={showUndatedAssignments}
            id={undatedId}
            onCheckedChange={setShowUndatedAssignments}
          />
        }
        description={t("undated_assignments_description")}
        descriptionId={undatedDescriptionId}
        htmlFor={undatedId}
        icon={CalendarOff}
        orientation="horizontal"
        title={t("undated_assignments")}
      />
      <Separator />
      <SettingRow
        badge={
          hiddenCount > 0 ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 font-medium text-secondary-foreground text-xs tabular-nums">
              {hiddenCount}
            </span>
          ) : null
        }
        control={
          <>
            <Button
              aria-describedby={hiddenItemsDescriptionId}
              disabled={cleared || hiddenCount === 0}
              onClick={handleClearHidden}
              size="sm"
              variant="outline"
            >
              {cleared ? (
                <Check data-icon="inline-start" />
              ) : (
                <BrushCleaning data-icon="inline-start" />
              )}
              <span>{cleared ? t("restored") : t("restore_all")}</span>
            </Button>
            <span aria-live="polite" className="sr-only">
              {cleared ? t("restored") : ""}
            </span>
          </>
        }
        description={t("hidden_items_description")}
        descriptionId={hiddenItemsDescriptionId}
        icon={EyeOff}
        title={t("hidden_items")}
      />
    </SettingSection>
  );
}
