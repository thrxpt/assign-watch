import { Clock, Keyboard, Languages, PersonStanding } from "lucide-react";
import { useId } from "react";

import { useMotionPreferences } from "@/components/motion-preferences";
import { SegmentedControl } from "@/components/segmented-control";
import { SettingRow, SettingSection } from "@/components/setting-section";
import { SHORTCUT_KEYS, ShortcutKbd } from "@/components/shortcut-kbd";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { Language, TimeFormat } from "@/lib/preferences";
import { useI18n } from "@/lib/use-i18n";
import { useTimeFormat } from "@/lib/use-time-format";

export function GeneralSettingsSection() {
  const { language, setLanguage, t } = useI18n();
  const { reduceMotion, setReduceMotion } = useMotionPreferences();
  const { timeFormat, setTimeFormat } = useTimeFormat();

  const languageTitleId = useId();
  const languageDescriptionId = useId();
  const timeFormatTitleId = useId();
  const timeFormatDescriptionId = useId();
  const reduceMotionId = useId();
  const reduceMotionDescriptionId = useId();
  const keyboardShortcutDescriptionId = useId();

  const languageOptions: { label: string; value: Language }[] = [
    { label: t("language_auto"), value: "auto" },
    { label: t("language_en"), value: "en" },
    { label: t("language_th"), value: "th" },
  ];

  const timeFormatOptions: { label: string; value: TimeFormat }[] = [
    { label: t("time_format_12h"), value: "12h" },
    { label: t("time_format_24h"), value: "24h" },
  ];

  return (
    <SettingSection title={t("settings_general")}>
      <SettingRow
        control={
          <SegmentedControl
            aria-describedby={languageDescriptionId}
            aria-labelledby={languageTitleId}
            onValueChange={setLanguage}
            options={languageOptions}
            value={language}
          />
        }
        description={t("language_description")}
        descriptionId={languageDescriptionId}
        icon={Languages}
        title={t("language")}
        titleId={languageTitleId}
      />
      <Separator />
      <SettingRow
        control={
          <SegmentedControl
            aria-describedby={timeFormatDescriptionId}
            aria-labelledby={timeFormatTitleId}
            className="tabular-nums"
            onValueChange={setTimeFormat}
            options={timeFormatOptions}
            value={timeFormat}
          />
        }
        description={t("time_format_description")}
        descriptionId={timeFormatDescriptionId}
        icon={Clock}
        title={t("time_format")}
        titleId={timeFormatTitleId}
      />
      <Separator />
      <SettingRow
        control={
          <Switch
            aria-describedby={reduceMotionDescriptionId}
            checked={reduceMotion}
            id={reduceMotionId}
            onCheckedChange={setReduceMotion}
          />
        }
        description={t("reduce_motion_description")}
        descriptionId={reduceMotionDescriptionId}
        htmlFor={reduceMotionId}
        icon={PersonStanding}
        orientation="horizontal"
        title={t("reduce_motion")}
      />
      <Separator />
      <SettingRow
        control={
          <ShortcutKbd
            aria-label={`${t("keyboard_shortcut_label")}: ${SHORTCUT_KEYS.join(" + ")}`}
            kbdClassName="mb-0 h-6 min-w-6 px-1.5 text-xs"
          />
        }
        description={t("keyboard_shortcut_description")}
        descriptionId={keyboardShortcutDescriptionId}
        icon={Keyboard}
        orientation="horizontal"
        title={t("keyboard_shortcut")}
      />
    </SettingSection>
  );
}
