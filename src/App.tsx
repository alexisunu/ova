import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { useAddWord } from "./hooks/useAddWord";
import { supabase } from "./lib/supabase";
import { Logo } from "./components/Logo";
import { TabBar, type Tab } from "./components/TabBar";
import { CloseIcon } from "./components/icons";
import { LoginPage } from "./pages/LoginPage";
import { TodayPage } from "./pages/TodayPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { AddPage } from "./pages/AddPage";

function App() {
  const { session, loading } = useSession();
  const [tab, setTab] = useState<Tab>("today");
  const [reviewing, setReviewing] = useState(false);
  // El flujo de agregar vive aquí para no perder la vista previa al cambiar de pestaña.
  const addFlow = useAddWord();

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

  return (
    <>
      {tab === "today" && (
        <TodayPage
          onStartReview={() => setReviewing(true)}
          onAddWord={(word) => {
            // Si ya hay una traducción en curso, solo se cambia de pestaña.
            if (addFlow.phase.kind !== "translating") addFlow.submit(word);
            setTab("add");
          }}
          onSeeAll={() => setTab("words")}
        />
      )}
      {tab === "add" && <AddPage flow={addFlow} onSeeCard={() => setTab("words")} />}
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
      <TabBar active={tab} onChange={setTab} />
    </>
  );
}

export default App;
