"use client";

import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function CommitGate() {
  const { session, commit } = useSession();
  const { profile } = useScript();
  const router = useRouter();

  useEffect(() => {
    if (session.committed) router.replace("/home");
  }, [session.committed, router]);

  return (
    <section className="view commit">
      <div>
        <p className="kicker">{profile.splash.product}</p>
        <h1 className="display quote">{profile.commitment}</h1>
        <p className="note">{profile.fiction}</p>
      </div>
      <button className="btn primary" type="button" onClick={commit} disabled={session.committed}>
        I commit
      </button>
    </section>
  );
}
