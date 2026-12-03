import { useEffect } from "react";

import { browser } from "#imports";
import { AssignmentsSettingsSection } from "@/components/settings-assignments-section";
import { SettingsFooter } from "@/components/settings-footer";
import { GeneralSettingsSection } from "@/components/settings-general-section";
import { I18nProvider, useI18n } from "@/lib/use-i18n";

function OptionsContent() {
  const { locale, t } = useI18n();

  useEffect(() => {
    document.title = `Assign Watch - ${t("settings")}`;
    document.documentElement.lang = locale;
  }, [locale, t]);

  return (
    <div className="flex min-h-screen justify-center bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <header className="flex items-center gap-3.5">
          <img
            alt="Assign Watch"
            className="size-12 shrink-0"
            height={48}
            src={browser.runtime.getURL("/icons/128.png")}
            width={48}
          />
          <div className="flex min-w-0 flex-col justify-between gap-1">
            <h1 className="font-semibold text-xl leading-6 tracking-tight">
              Assign Watch
            </h1>
            <p className="text-muted-foreground text-sm leading-5">
              {t("settings")}
            </p>
          </div>
        </header>

        <main className="flex flex-col gap-6">
          <GeneralSettingsSection />
          <AssignmentsSettingsSection />
        </main>

        <SettingsFooter version={browser.runtime.getManifest().version} />
      </div>
    </div>
  );
}

function App() {
  return (
    <I18nProvider>
      <OptionsContent />
    </I18nProvider>
  );
}

export default App;
