import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { supabase } from "./lib/supabase";
import { Logo } from "./components/Logo";
import { TabBar, type Tab } from "./components/TabBar";
import { CloseIcon } from "./components/icons";
import { LoginPage } from "./pages/LoginPage";
import { TodayPage } from "./pages/TodayPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

function App() {
  const { session, loading } = useSession();
  const [tab, setTab] = useState<Tab>("today");
  const [reviewing, setReviewing] = useState(false);
  // Palabra escrita en Hoy que se pasa a la pestaña Agregar.
  const [wordToAdd, setWordToAdd] = useState<string | null>(null);

  // Mientras se lee la sesión guardada, evita que parpadee el login.
  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Logo size={64} />
      </div>
    );
  }

  if (!session) return <LoginPage />;

  // Repaso a pantalla completa, sin barra de pestañas (temporal).
  if (reviewing) {
    return (
      <main className="mx-auto max-w-md px-4 pt-10">
        <button
          type="button"
          onClick={() => setReviewing(false)}
          aria-label="Salir del repaso"
          className="-ml-2 flex size-10 items-center justify-center rounded-full"
        >
          <CloseIcon className="size-6" />
        </button>
        <h1 className="mt-6 text-[28px] font-semibold">Repaso</h1>
        <p className="mt-3 text-muted">Esta pantalla llega en un próximo paso.</p>
      </main>
    );
  }

  function changeTab(next: Tab) {
    if (next !== "add") setWordToAdd(null);
    setTab(next);
  }

  return (
    <>
      {tab === "today" && (
        <TodayPage
          onStartReview={() => setReviewing(true)}
          onAddWord={(word) => {
            setWordToAdd(word);
            setTab("add");
          }}
          onSeeAll={() => changeTab("words")}
        />
      )}
      {tab === "add" && (
        <PlaceholderPage title="Agregar palabra">
          {wordToAdd && (
            <p>
              Palabra recibida: <strong>{wordToAdd}</strong>
            </p>
          )}
        </PlaceholderPage>
      )}
      {tab === "words" && <PlaceholderPage title="Mis palabras" />}
      {tab === "settings" && (
        <PlaceholderPage title="Ajustes">
          <p className="text-muted">{session.user.email}</p>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="self-start font-medium text-danger"
          >
            Cerrar sesión
          </button>
        </PlaceholderPage>
      )}
      <TabBar active={tab} onChange={changeTab} />
    </>
  );
}

export default App;
