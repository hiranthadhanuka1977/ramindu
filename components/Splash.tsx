"use client";

import authCopy from "@/data/auth.json";
import { useScript } from "@/lib/useScript";
import { useAuth } from "@/lib/auth";
import { useSession } from "@/lib/session";
import Link from "next/link";

export function Splash() {
  const { user, signOut } = useAuth();
  const { session } = useSession();
  const { profile } = useScript();
  const copy = profile.splash;

  if (!user) {
    return (
      <section className="view splash">
        <div className="splash-copy">
          <ProductName lines={copy.productLines} />
        </div>
        <Tagline lines={copy.lines} />
        <div className="auth-actions">
          <Link className="btn primary" href="/sign-in">
            {authCopy.signIn}
          </Link>
          <Link className="btn ghost" href="/register">
            {authCopy.register}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="view splash">
      <div className="splash-copy">
        <ProductName lines={copy.productLines} />
        <p className="note">{copy.note}</p>
        <p className="signed-in">
          {authCopy.signedIn} {user.email}
        </p>
      </div>
      <Tagline lines={copy.lines} />
      <div className="auth-actions">
        <Link className="btn primary" href={session.committed ? "/home" : "/commit"}>
          {session.committed ? copy.continue : copy.enter}
        </Link>
        <button className="btn text" type="button" onClick={signOut}>
          {authCopy.signOut}
        </button>
      </div>
    </section>
  );
}

function ProductName({ lines }: { lines: string[] }) {
  return (
    <h1 className="display product-name">
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </h1>
  );
}

function Tagline({ lines }: { lines: string[] }) {
  return (
    <p className="tagline">
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </p>
  );
}
