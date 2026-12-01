import { lazy, Suspense, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { useSession } from "./hooks/useSession";
import { useAddWord } from "./hooks/useAddWord";
import { Logo } from "./components/Logo";
import { TabBar, type Tab } from "./components/TabBar";
import { LeaveGuardProvider } from "./components/LeaveGuardProvider";
import { useLeaveGuard } from "./hooks/useLeaveGuard";
import { PageFallback } from "./components/PageFallback";

// Cada pantalla en su propio chunk (todos quedan en el precache de la PWA).
const LoginPage = lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const TodayPage = lazy(() => import("./pages/TodayPage").then((m) => ({ default: m.TodayPage })));
const AddPage = lazy(() => import("./pages/AddPage").then((m) => ({ default: m.AddPage })));
const ReviewPage = lazy(() => import("./pages/ReviewPage").then((m) => ({ default: m.ReviewPage })));
const WordsPage = lazy(() => import("./pages/WordsPage").then((m) => ({ default: m.WordsPage })));
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);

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

  if (!session) {
    return (
      <Suspense fallback={<PageFallback />}>
        <LoginPage />
      </Suspense>
    );
  }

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
      <Suspense fallback={<PageFallback />}>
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
      </Suspense>
    );
  }

  return (
    <>
      <Suspense fallback={<PageFallback />}>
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
      </Suspense>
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
