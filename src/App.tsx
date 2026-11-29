import { useSession } from "./hooks/useSession";
import { supabase } from "./lib/supabase";
import { Logo } from "./components/Logo";
import { LoginPage } from "./pages/LoginPage";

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

  // Pantalla temporal: se reemplaza por "Hoy" en el siguiente paso.
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-start gap-4 px-6 pt-24">
      <Logo size={56} />
      <h1 className="text-3xl font-semibold">Sesión iniciada</h1>
      <p className="text-muted">{session.user.email}</p>
      <button
        type="button"
        onClick={() => supabase.auth.signOut()}
        className="font-medium text-danger"
      >
        Cerrar sesión
      </button>
    </main>
  );
}

export default App;
