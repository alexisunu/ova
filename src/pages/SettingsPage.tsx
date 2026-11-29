import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { setSpeechRate, setTheme, type SpeechRate, type ThemePreference } from "../lib/settings";
import { canSpeak, findEnglishVoice, speak } from "../lib/speech";
import { getInstallState, isIOS, promptInstall, subscribeInstall } from "../lib/install";
import { useSettings } from "../hooks/useSettings";
import { SegmentedControl } from "../components/SegmentedControl";
import { BottomSheet } from "../components/BottomSheet";
import {
  ChevronRightIcon,
  DownloadIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  SpeakerIcon,
  SunIcon,
} from "../components/icons";

type SettingsPageProps = {
  email: string;
};

type Sheet = "install" | "signOut" | null;

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: ReactNode }[] = [
  { value: "system", label: "Sistema", icon: <MonitorIcon /> },
  { value: "light", label: "Claro", icon: <SunIcon /> },
  { value: "dark", label: "Oscuro", icon: <MoonIcon /> },
];

const RATE_OPTIONS: { value: SpeechRate; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "slow", label: "Lenta" },
];

/** Si hay voz en inglés de EE. UU.; las voces cargan de forma asíncrona. */
function useHasEnglishVoice() {
  const [hasVoice, setHasVoice] = useState(() => Boolean(findEnglishVoice()));
  useEffect(() => {
    if (!canSpeak) return;
    const update = () => setHasVoice(Boolean(findEnglishVoice()));
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, []);
  return hasVoice;
}

export function SettingsPage({ email }: SettingsPageProps) {
  const settings = useSettings();
  const installState = useSyncExternalStore(subscribeInstall, getInstallState);
  const hasVoice = useHasEnglishVoice();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [signingOut, setSigningOut] = useState(false);

  function install() {
    if (installState === "available") promptInstall();
    else setSheet("install");
  }

  async function signOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    // Al cerrar sesión, App muestra el login y esta pantalla se desmonta.
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col px-4 pt-12 pb-[calc(96px+env(safe-area-inset-bottom))]">
      <h1 className="text-[28px] font-semibold">Ajustes</h1>

      <Section title="Apariencia">
        <SegmentedControl label="Apariencia" options={THEME_OPTIONS} value={settings.theme} onChange={setTheme} />
      </Section>

      <Section title="Pronunciación">
        <Card>
          <div className="flex items-center justify-between gap-4 px-4 py-2.5">
            <span className="text-[17px]">Velocidad de la voz</span>
            <div className="w-[170px]">
              <SegmentedControl
                label="Velocidad de la voz"
                options={RATE_OPTIONS}
                value={settings.speechRate}
                onChange={setSpeechRate}
                size="sm"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => speak("Hello! This is how I sound.")}
            disabled={!canSpeak || !hasVoice}
            className="flex h-14 w-full items-center gap-3 px-4 text-left disabled:opacity-60"
          >
            <SpeakerIcon />
            <span className="flex-1 text-[17px]">Probar voz</span>
            <span className="text-[15px] text-muted">{hasVoice ? "en-US" : "No disponible"}</span>
          </button>
        </Card>
      </Section>

      <Section title="App">
        <Card>
          {installState === "installed" ? (
            <div className="flex h-14 items-center gap-3 px-4">
              <DownloadIcon />
              <span className="flex-1 text-[17px]">Ya está instalada</span>
            </div>
          ) : (
            <button type="button" onClick={install} className="flex h-14 w-full items-center gap-3 px-4 text-left">
              <DownloadIcon />
              <span className="flex-1 text-[17px]">Instalar en la pantalla de inicio</span>
              <ChevronRightIcon className="text-muted" />
            </button>
          )}
          <div className="flex h-14 items-center justify-between px-4">
            <span className="text-[17px]">Versión</span>
            <span className="text-[15px] text-muted">{__APP_VERSION__}</span>
          </div>
        </Card>
      </Section>

      <Section title="Cuenta">
        <Card>
          <div className="flex h-14 items-center justify-between gap-4 px-4">
            <span className="text-[17px]">Correo</span>
            <span className="truncate text-[15px] text-muted">{email}</span>
          </div>
          <button
            type="button"
            onClick={() => setSheet("signOut")}
            className="flex h-14 w-full items-center gap-3 px-4 text-left text-danger"
          >
            <LogOutIcon />
            <span className="text-[17px]">Cerrar sesión</span>
          </button>
        </Card>
      </Section>

      <BottomSheet open={sheet === "install"} onClose={() => setSheet(null)} labelledBy="install-title">
        <h2 id="install-title" className="text-[22px] leading-tight font-semibold">
          Instalar Ova
        </h2>
        {isIOS() ? (
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-[15px] text-muted">
            <li>
              Toca el botón <strong className="font-semibold text-text">Compartir</strong> (el cuadro con
              una flecha hacia arriba).
            </li>
            <li>
              Elige <strong className="font-semibold text-text">Agregar a inicio</strong>.
            </li>
          </ol>
        ) : (
          <p className="mt-3 text-[15px] text-muted">
            Abre el menú del navegador y elige{" "}
            <strong className="font-semibold text-text">Instalar app</strong> o{" "}
            <strong className="font-semibold text-text">Agregar a la pantalla de inicio</strong>.
          </p>
        )}
        <button
          type="button"
          onClick={() => setSheet(null)}
          className="mt-6 h-[52px] w-full rounded-xl bg-primary text-[17px] font-semibold text-on-primary"
        >
          Entendido
        </button>
      </BottomSheet>

      <BottomSheet
        open={sheet === "signOut"}
        onClose={() => !signingOut && setSheet(null)}
        labelledBy="signout-title"
      >
        <h2 id="signout-title" className="text-[22px] leading-tight font-semibold">
          ¿Cerrar sesión?
        </h2>
        <p className="mt-1 text-[15px] text-muted">
          Tendrás que entrar de nuevo con tu correo y contraseña.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="h-[52px] rounded-xl bg-danger text-[17px] font-semibold text-surface disabled:opacity-60"
          >
            {signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
          </button>
          <button
            type="button"
            onClick={() => setSheet(null)}
            disabled={signingOut}
            className="h-[52px] rounded-xl border border-border bg-surface text-[17px] font-medium"
          >
            Cancelar
          </button>
        </div>
      </BottomSheet>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-[13px] font-medium tracking-wide text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {children}
    </div>
  );
}
