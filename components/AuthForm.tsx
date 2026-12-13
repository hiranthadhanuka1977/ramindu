"use client";

import authCopy from "@/data/auth.json";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const errors: Record<string, string> = {
  missing: authCopy.missing,
  badEmail: authCopy.badEmail,
  shortPassword: authCopy.shortPassword,
  needName: authCopy.needName,
  noAccount: authCopy.noAccount,
  wrongPassword: authCopy.wrongPassword,
  taken: authCopy.taken,
};

export function AuthForm({ mode }: { mode: "sign-in" | "register" }) {
  const { signIn, register } = useAuth();
  const router = useRouter();
  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [person, setPerson] = useState(0);
  const [email, setEmail] = useState(isRegister ? "" : authCopy.demos[0].email);
  const [password, setPassword] = useState(isRegister ? "" : authCopy.demos[0].password);
  const [error, setError] = useState<string | null>(null);

  const choosePerson = (index: number) => {
    const demo = authCopy.demos[index];
    setPerson(index);
    setEmail(demo.email);
    setPassword(demo.password);
    setError(null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password || (isRegister && !name.trim())) {
      setError(isRegister && !name.trim() ? errors.needName : errors.missing);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(errors.badEmail);
      return;
    }
    if (password.length < 6) {
      setError(errors.shortPassword);
      return;
    }
    const code = isRegister
      ? register(name, trimmedEmail, password)
      : signIn(trimmedEmail, password);
    if (code) {
      setError(errors[code] ?? errors.missing);
      return;
    }
    router.replace(isRegister ? "/" : "/commit");
  };

  return (
    <section className="view auth-screen">
      <form className="auth-form" onSubmit={submit}>
        <Link href="/" className="back">
          Back
        </Link>
        <p className="auth-kicker">{authCopy.kicker}</p>
        <h1 className="auth-heading">{isRegister ? authCopy.registerTitle : authCopy.signInTitle}</h1>
        <p className="auth-lead">{isRegister ? authCopy.registerLead : authCopy.signInLead}</p>
        {isRegister ? null : (
          <div className="account-switch" role="group" aria-label={authCopy.switchLead}>
            {authCopy.demos.map((demo, index) => (
              <button
                key={demo.email}
                className={person === index ? "on" : ""}
                type="button"
                onClick={() => choosePerson(index)}
              >
                <strong>{demo.name}</strong>
                <small>{demo.role}</small>
              </button>
            ))}
          </div>
        )}
        {isRegister ? (
          <label className="field">
            <span>{authCopy.name}</span>
            <input
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        ) : null}
        <label className="field">
          <span>{authCopy.email}</span>
          <input
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          <span>{authCopy.password}</span>
          <input
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button className="btn primary auth-submit" type="submit">
          {isRegister ? authCopy.register : authCopy.signIn}
        </button>
        <p className="auth-switch">
          {isRegister ? authCopy.haveAccountLead : authCopy.needAccountLead}{" "}
          <Link href={isRegister ? "/sign-in" : "/register"}>
            {isRegister ? authCopy.haveAccount : authCopy.needAccount}
          </Link>
        </p>
      </form>
    </section>
  );
}
