"use client";

import { practiceOpen, ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import Link from "next/link";

const flagFor: Record<string, "bigger" | "barrier" | "standard" | "breaths" | null> = {
  bigger: "bigger",
  barrier: "barrier",
  standard: "standard",
  breaths: "breaths",
  forces: null,
};

export function PracticeList() {
  const { session } = useSession();
  const { practices, profile } = useScript();
  const open = practices.cards.filter((card) => practiceOpen(card.id, session));

  return (
    <section className="view">
      <header className="topbar">
        <p className="kicker">{profile.name}</p>
        <h1 className="screen-title">{ui.practiceTitle}</h1>
      </header>
      <div className="scroll pad">
        <div className="stack">
          {open.length === 0 ? <p className="lede">{ui.practiceEmpty}</p> : null}
          {open.map((card) => {
            const flag = flagFor[card.id];
            const done = flag ? session.practice[flag] : false;
            if (card.locked) {
              return (
                <article key={card.id} className="card locked" aria-disabled="true">
                  <p className="kicker">{ui.locked}</p>
                  <h2>{card.title}</h2>
                  <p className="muted">{card.summary}</p>
                </article>
              );
            }
            return (
              <Link key={card.id} href={`/practice/${card.id}`} className="card card-link">
                <p className={done ? "kicker accent" : "kicker"}>{done ? ui.done : card.kicker}</p>
                <h2>{card.title}</h2>
                <p className="muted">{card.summary}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
