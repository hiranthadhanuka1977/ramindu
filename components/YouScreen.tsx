"use client";

import authCopy from "@/data/auth.json";
import { StatusBoard } from "@/components/StatusBoard";
import { links, practiceOpen, ui } from "@/lib/content";
import { useAuth } from "@/lib/auth";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { useState } from "react";

export function YouScreen() {
  const { signOut } = useAuth();
  const { session, reset, showAction } = useSession();
  const { home, practices, profile } = useScript();
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="view">
      <header className="topbar">
        <p className="kicker">{ui.record}</p>
        <h1 className="screen-title">{profile.name}</h1>
      </header>
      <div className="scroll pad">
        <StatusBoard />
        <p className="note">{profile.fiction}</p>
        <dl className="record">
          <div>
            <dt>{ui.person}</dt>
            <dd>
              {profile.age} · {profile.role} · {profile.city}
            </dd>
            <dd className="muted">{profile.firm}</dd>
          </div>
          <div>
            <dt>{ui.language}</dt>
            <dd>{profile.language}</dd>
          </div>
          <div>
            <dt>{home.burning}</dt>
            <dd>{session.burningMatter ?? ui.notYet}</dd>
          </div>
          <div>
            <dt>{ui.belief}</dt>
            <dd>{session.belief ?? ui.notYet}</dd>
          </div>
          <div>
            <dt>{home.standard}</dt>
            <dd>{session.standard ?? ui.notYet}</dd>
          </div>
          <div>
            <dt>{session.actionStatus === "done" ? ui.completed : ui.notCompleted}</dt>
            <dd>
              {session.actionId ? (
                <button
                  className="inline-button"
                  type="button"
                  onClick={() => showAction(session.actionId as string)}
                >
                  {session.messages.find((message) => message.actionId === session.actionId)?.text}
                </button>
              ) : (
                ui.notYet
              )}
            </dd>
          </div>
        </dl>
        <h2 className="subhead">{ui.practices}</h2>
        {practices.cards.filter((card) => !card.locked && practiceOpen(card.id, session)).length === 0 ? (
          <p className="lede">{ui.practiceEmpty}</p>
        ) : (
          <ul className="days">
            {practices.cards
              .filter((card) => !card.locked && practiceOpen(card.id, session))
              .map((card) => (
                <li key={card.id} className="day">
                  <Link href={`/practice/${card.id}`}>
                    <span>{card.title}</span>
                    <span>
                      {session.practice[card.id as "bigger" | "barrier" | "standard" | "breaths"]
                        ? ui.done
                        : ui.notYet}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        )}
        <h2 className="subhead">From Ramindu</h2>
        <div className="link-list">
          {links.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
              <span>{link.label}</span>
              <small>{link.note}</small>
            </a>
          ))}
        </div>
        <button className="btn ghost block-gap" type="button" onClick={signOut}>
          {authCopy.signOut}
        </button>
        <button
          className="btn text danger"
          type="button"
          onClick={() => {
            if (!confirming) {
              setConfirming(true);
              return;
            }
            reset();
          }}
        >
          {confirming ? ui.resetConfirm : ui.reset}
        </button>
      </div>
    </section>
  );
}
