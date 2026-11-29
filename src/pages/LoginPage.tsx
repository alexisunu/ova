import { useState, type FormEvent } from "react";
import { isAuthApiError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { Logo } from "../components/Logo";
import { Notice } from "../components/Notice";
import {
  AlertIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  WifiOffIcon,
} from "../components/icons";

type LoginError = "credentials" | "offline" | "unknown";

type FieldErrors = {
  email?: string;
  password?: string;
};

const inputBase =
  "h-[45px] w-full rounded-xl border bg-surface px-4 text-base text-text outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25 read-only:opacity-70";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    const errors: FieldErrors = {};
    if (!trimmedEmail) errors.email = "Escribe tu correo.";
    if (!password) errors.password = "Escribe tu contraseña.";
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    if (!navigator.onLine) {
      setError("offline");
      return;
    }

    setError(null);
    setSubmitting(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    // Si sale bien, onAuthStateChange cambia la sesión y App muestra la app.
    if (authError) {
      setSubmitting(false);
      if (isAuthRetryableFetchError(authError)) setError("offline");
      else if (isAuthApiError(authError) && authError.code === "invalid_credentials")
        setError("credentials");
      else setError("unknown");
    }
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col px-6 pt-24 pb-8">
      <Logo />

      <h1 className="mt-7 text-[40px] leading-tight font-semibold tracking-tight">
        Hola de nuevo
      </h1>
      <p className="mt-2 text-base text-muted">
        Entra para ver tus tarjetas del día.
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-10 flex flex-col">
        <label htmlFor="email" className="mb-2 text-sm text-muted">
          Correo
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          readOnly={submitting}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
          className={`${inputBase} ${fieldErrors.email ? "border-danger" : "border-border"}`}
        />
        {fieldErrors.email && (
          <p id="email-error" className="mt-2 text-sm text-danger">
            {fieldErrors.email}
          </p>
        )}

        <label htmlFor="password" className="mt-6 mb-2 text-sm text-muted">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            readOnly={submitting}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            className={`${inputBase} pr-12 ${fieldErrors.password ? "border-danger" : "border-border"}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1 flex w-11 items-center justify-center rounded-lg text-muted hover:text-text"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        {fieldErrors.password && (
          <p id="password-error" className="mt-2 text-sm text-danger">
            {fieldErrors.password}
          </p>
        )}

        {error && (
          <div className="mt-6">
            {error === "offline" ? (
              <Notice icon={<WifiOffIcon />}>
                Sin conexión. Conéctate para entrar.
              </Notice>
            ) : (
              <Notice tone="danger" icon={<AlertIcon />}>
                {error === "credentials"
                  ? "Correo o contraseña incorrectos."
                  : "No se pudo entrar. Intenta de nuevo."}
              </Notice>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-7 h-[52px] rounded-xl bg-primary text-base font-semibold text-on-primary transition active:scale-[0.99] disabled:opacity-70"
        >
          {submitting ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <p className="mt-auto flex items-center justify-center gap-2 pt-12 text-sm text-muted">
        <LockIcon className="size-4" />
        App de uso personal. No hay registro abierto.
      </p>
    </main>
  );
}
