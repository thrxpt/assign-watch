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
            className="size-10 shrink-0"
            height={40}
            src={browser.runtime.getURL("/icons/128.png")}
            width={40}
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-xl tracking-tight">
                Assign Watch
              </h1>
              <span className="rounded-full border bg-secondary px-2 py-0.5 font-medium text-secondary-foreground text-xs tabular-nums">
                v{browser.runtime.getManifest().version}
              </span>
            </div>
            <p className="text-muted-foreground text-sm">{t("settings")}</p>
          </div>
        </header>

        <main className="flex flex-col gap-6">
          <GeneralSettingsSection />
          <AssignmentsSettingsSection />
        </main>

        <SettingsFooter />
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
