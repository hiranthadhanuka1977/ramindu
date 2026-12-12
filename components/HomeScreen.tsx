"use client";

import { ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import Link from "next/link";

export function HomeScreen() {
  const { session, setClock, showAction } = useSession();
  const { home } = useScript();
  const started = session.messages.some((message) => message.speaker === "kasun");
  const block = !session.actionId
    ? session.burningMatter
      ? home.mid
      : home.before
    : session.clock === "morning"
      ? home.morning
      : home.after;

  const primary = !started
    ? home.talk
    : session.clock === "evening" && session.actionId
      ? home.review
      : home.continue;

  return (
    <section className="view">
      <div className="scroll pad">
        <div className="home-head">
          <p className="kicker">{block.kicker}</p>
          {session.actionId ? (
            <div className="when" role="group" aria-label="When">
              <button
                type="button"
                className={session.clock === "evening" ? "on" : ""}
                onClick={() => setClock("evening")}
              >
                Evening
              </button>
              <button
                type="button"
                className={session.clock === "morning" ? "on" : ""}
                onClick={() => setClock("morning")}
              >
                Morning
              </button>
            </div>
          ) : null}
        </div>
        <h1 className="display home-line">{block.line}</h1>
        <div className="brief">
          {session.burningMatter ? (
            <article className="story matter">
              <img src="/images/burning-matter.jpg" alt="" />
              <div className="copy">
                <p className="brief-label">{home.burning}</p>
                <p className="brief-text">{session.burningMatter}</p>
              </div>
            </article>
          ) : null}
          {session.standard ? (
            <article className="story standard">
              <img src="/images/standard.jpg" alt="" />
              <div className="copy">
                <p className="brief-label">{home.standard}</p>
                <p className="brief-text">{session.standard}</p>
              </div>
            </article>
          ) : null}
          {session.actionId ? (
            <button
              className={session.actionStatus === "done" ? "task is-done" : "task is-open"}
              type="button"
              onClick={() => showAction(session.actionId as string)}
            >
              <span className="task-mark" aria-hidden="true" />
              <span className="task-copy">
                <span className="task-status">
                  {session.actionStatus === "done" ? ui.completed : ui.notCompleted}
                </span>
                <span className="task-title">
                  {session.messages.find((message) => message.actionId === session.actionId)?.text}
                </span>
              </span>
            </button>
          ) : null}
        </div>
      </div>
      <div className="dock">
        <Link className="btn primary" href="/coach">
          {primary}
        </Link>
        <Link className="btn ghost" href="/practice">
          {home.practice}
        </Link>
      </div>
    </section>
  );
}
