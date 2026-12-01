import { useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { useSession } from "./hooks/useSession";
import { useAddWord } from "./hooks/useAddWord";
import { Logo } from "./components/Logo";
import { TabBar, type Tab } from "./components/TabBar";
import { LeaveGuardProvider } from "./components/LeaveGuardProvider";
import { useLeaveGuard } from "./hooks/useLeaveGuard";
import { LoginPage } from "./pages/LoginPage";
import { TodayPage } from "./pages/TodayPage";
import { AddPage } from "./pages/AddPage";
import { ReviewPage } from "./pages/ReviewPage";
import { WordsPage } from "./pages/WordsPage";
import { SettingsPage } from "./pages/SettingsPage";

function App() {
  const { session, loading } = useSession();

  // Mientras se lee la sesión guardada, evita que parpadee el login.
  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Logo size={64} />
      </div>
    );
  }

  if (!session) return <LoginPage />;

  // Al cerrar sesión, MainApp se desmonta y su estado (pestaña, vista previa…) se reinicia.
  return (
    <LeaveGuardProvider>
      <MainApp session={session} />
    </LeaveGuardProvider>
  );
}

function MainApp({ session }: { session: Session }) {
  const [tab, setTab] = useState<Tab>("today");
  const [reviewing, setReviewing] = useState(false);
  // El flujo de agregar vive aquí para no perder la vista previa al cambiar de pestaña.
  const addFlow = useAddWord();
  // Palabra abierta en el detalle de la pestaña Palabras.
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  // Si la pantalla actual tiene cambios sin guardar, pregunta antes de navegar.
  const { confirmLeave } = useLeaveGuard();

  // Repaso a pantalla completa, sin barra de pestañas.
  if (reviewing) {
    return (
      <ReviewPage
        onExit={() => {
          setReviewing(false);
          setTab("today");
        }}
        onAddWords={() => {
          setReviewing(false);
          setTab("add");
        }}
      />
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
          onSeeAll={() => {
            setOpenCardId(null);
            setTab("words");
          }}
        />
      )}
      {tab === "add" && (
        <AddPage
          flow={addFlow}
          onSeeCard={(id) => {
            setOpenCardId(id);
            setTab("words");
          }}
        />
      )}
      {tab === "words" && (
        <WordsPage
          openCardId={openCardId}
          onOpenCard={setOpenCardId}
          onAddWord={() => setTab("add")}
        />
      )}
      {tab === "settings" && <SettingsPage email={session.user.email ?? ""} />}
      <TabBar
        active={tab}
        onChange={(next) => {
          // Tocar la pestaña actual no navega (salvo "Palabras", que vuelve a la lista).
          if (next === tab && next !== "words") return;
          confirmLeave(() => {
            if (next === "words" && tab === "words") setOpenCardId(null);
            setTab(next);
          });
        }}
      />
    </>
  );
}

export default App;
