"use client";

import { practiceOpen, ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import { useRouter } from "next/navigation";

export function HomeScreen() {
  const router = useRouter();
  const { session, setClock, showAction, enterMode } = useSession();
  const { home } = useScript();
  const started = session.messages.some((message) => message.speaker === "kasun");
  const block = !session.actionId
    ? session.burningMatter
      ? home.mid
      : home.before
    : session.clock === "morning"
      ? home.morning
      : home.after;

  const openMode = (mode: "goal" | "talk") => {
    enterMode(mode);
    router.push("/coach");
  };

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
        <Progress />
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
        {session.modeChosen ? null : (
          <div className="modes">
            <p className="kicker">{ui.modesLead}</p>
            <button className="mode goal" type="button" onClick={() => openMode("goal")}>
              <span className="mode-bar" aria-hidden="true" />
              <span className="mode-copy">
                <strong>{ui.goalModeTitle}</strong>
                <span className="mode-body">{ui.goalModeBody}</span>
              </span>
              <span className="mode-go" aria-hidden="true">
                <Chevron />
              </span>
            </button>
            <button className="mode talk" type="button" onClick={() => openMode("talk")}>
              <span className="mode-bar" aria-hidden="true" />
              <span className="mode-copy">
                <strong>{ui.talkModeTitle}</strong>
                <span className="mode-body">{ui.talkModeBody}</span>
              </span>
              <span className="mode-go" aria-hidden="true">
                <Chevron />
              </span>
            </button>
          </div>
        )}
      </div>
      {session.modeChosen ? (
        <div className="dock">
          <button className="btn primary" type="button" onClick={() => router.push("/coach")}>
            {started || session.talkMessages.length > 0 ? home.continue : home.talk}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function Progress() {
  const { session } = useSession();
  const { practices } = useScript();
  const cards = practices.cards.filter((card) => !card.locked);
  const rows = cards.map((card) => {
    const key = card.id as "bigger" | "barrier" | "standard" | "breaths";
    const done = Boolean(session.practice[key]);
    const open = practiceOpen(card.id, session);
    return { id: card.id, title: card.title, done, open };
  });
  const doneCount = rows.filter((row) => row.done).length;
  const total = rows.length;
  const ratio = total === 0 ? 0 : doneCount / total;
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * ratio;
  const actionLabel = !session.actionId
    ? ui.notYet
    : session.actionStatus === "done"
      ? ui.completed
      : ui.notCompleted;

  return (
    <section className="progress" aria-label={ui.progress}>
      <p className="kicker">{ui.progress}</p>
      <div className="progress-board">
        <div className="ring">
          <svg viewBox="0 0 72 72" aria-hidden="true">
            <circle cx="36" cy="36" r={radius} />
            {filled > 0 ? (
              <circle
                className="ring-value"
                cx="36"
                cy="36"
                r={radius}
                strokeDasharray={`${filled} ${circumference - filled}`}
              />
            ) : null}
          </svg>
          <p>
            <strong>{doneCount}</strong>
            <span>
              {ui.progressOf} {total}
            </span>
          </p>
        </div>
        <dl>
          <div>
            <dt>{ui.actionCard}</dt>
            <dd>{actionLabel}</dd>
          </div>
          <div>
            <dt>{ui.libraryTitle}</dt>
            <dd>{session.library.length}</dd>
          </div>
          <div>
            <dt>{ui.practices}</dt>
            <dd>
              {rows.filter((row) => row.open).length} {ui.progressOf} {total} open
            </dd>
          </div>
        </dl>
      </div>
      <ul className="progress-bars">
        {rows.map((row) => (
          <li key={row.id}>
            <span>{row.title}</span>
            <span className="bar" aria-hidden="true">
              <span className={row.done ? "is-done" : row.open ? "is-open" : ""} />
            </span>
            <span className="bar-label">{row.done ? ui.done : row.open ? ui.notCompleted : ui.locked}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 5l7 7-7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
