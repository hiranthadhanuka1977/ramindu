"use client";

import { phaseOf, ui, type Script } from "@/lib/content";
import { primeSpeech, speakRamindu, stopSpeech } from "@/lib/speak";
import { useScript } from "@/lib/useScript";
import { useSession, type Message } from "@/lib/session";
import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";

export function CoachScreen() {
  const { session, chooseChip, setClock, showAction } = useSession();
  const { coach, home, profile } = useScript();
  const endRef = useRef<HTMLDivElement>(null);
  const visible = session.messages.filter((message) =>
    session.clock === "morning" ? true : message.phase === "evening",
  );
  const pending = session.pendingId ? coach.nodes[session.pendingId] : null;
  const chips =
    session.pendingId && pending && phaseOf(session.pendingId) === session.clock
      ? (pending.chips ?? [])
      : [];
  const dockChips = chips
    .map((chip, index) => ({ chip, index }))
    .filter(({ chip }) => !isInlineAction(session.pendingId, chip));
  const morningExists = session.messages.some((message) => message.nodeId === "m1");
  const heard = useRef<Set<string> | null>(null);
  const raminduLines = visible.filter(
    (message) => message.kind === "say" && message.speaker !== "kasun",
  );
  const raminduKey = raminduLines.map((message) => message.id).join("|");
  const raminduRef = useRef(raminduLines);
  raminduRef.current = raminduLines;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [visible.length, session.clock, session.firstLine, session.awaiting]);

  useEffect(() => {
    const lines = raminduRef.current;
    if (heard.current === null) {
      heard.current = new Set(lines.map((message) => message.id));
      return;
    }
    const fresh = lines.filter((message) => !heard.current?.has(message.id));
    fresh.forEach((message) => heard.current?.add(message.id));
    const latest = fresh.at(-1);
    if (latest) speakRamindu(latest.text);
  }, [raminduKey]);

  useEffect(() => () => stopSpeech(), []);

  const answer = (nodeId: string, index: number) => {
    primeSpeech();
    chooseChip(nodeId, index);
  };

  return (
    <section className="view">
      <header className="topbar">
        <p className="kicker">{session.clock === "morning" ? ui.morning : ui.evening}</p>
        <h1 className="screen-title">{ui.coachTitle}</h1>
      </header>
      <div className="scroll transcript">
        {session.firstLine ? (
          <aside className="context">
            <p className="kicker">{ui.fromPractice}</p>
            <p>{session.firstLine}</p>
          </aside>
        ) : null}
        {visible.map((message) => {
          const standard = standardAfter(message, coach);
          return (
            <Fragment key={message.id}>
              {message.kind === "action" && message.actionId ? (
                <button
                  className={
                    message.actionId === session.actionId && session.actionStatus === "done"
                      ? "action-card is-done"
                      : "action-card"
                  }
                  type="button"
                  onClick={() => showAction(message.actionId as string)}
                >
                  <span className="kicker">
                    {message.actionId === session.actionId && session.actionStatus === "done"
                      ? ui.completed
                      : message.actionId === session.actionId
                        ? ui.notCompleted
                        : ui.earlier}
                  </span>
                  <span>{message.text}</span>
                </button>
              ) : (
                <article className={message.speaker === "kasun" ? "bubble kasun" : "bubble ramindu"}>
                  <p className="who">{message.speaker === "kasun" ? profile.name : "Ramindu"}</p>
                  <p>{message.text}</p>
                </article>
              )}
              {standard ? (
                <article className="standard-mark">
                  <img src="/images/standard.jpg" alt="" />
                  <div className="copy">
                    <p className="brief-label">{home.standard}</p>
                    <p>{standard}</p>
                  </div>
                </article>
              ) : null}
              {message.nodeId === "e7" && session.pendingId === "e7" && !session.awaiting ? (
                <button
                  className="btn primary set-action"
                  type="button"
                  onClick={() => answer("e7", actionChipIndex(coach, "e7"))}
                >
                  {coach.nodes.e7.chips?.[actionChipIndex(coach, "e7")]?.label}
                </button>
              ) : null}
            </Fragment>
          );
        })}
        {session.awaiting ? (
          <article className="bubble ramindu typing" aria-live="polite">
            <p className="who">Ramindu</p>
            <p className="dots" aria-label="Ramindu is typing">
              <span />
              <span />
              <span />
            </p>
          </article>
        ) : null}
        <div ref={endRef} />
      </div>
      <div className="dock">
        {session.awaiting ? <p className="dock-note">Ramindu is replying</p> : null}
        {dockChips.length > 0 ? (
          <>
            <p className="dock-label">{ui.kasunReplies}</p>
            <div className="chips">
              {dockChips.map(({ chip, index }) => (
                <button
                  key={chip.label}
                  className="chip"
                  type="button"
                  onClick={() => answer(session.pendingId as string, index)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {chips.length === 0 && session.clock === "evening" && session.actionId ? (
          <>
            <p className="dock-note">{morningExists ? ui.morningSaved : ui.waiting}</p>
            <button
              className="btn primary"
              type="button"
              onClick={() => {
                primeSpeech();
                setClock("morning");
              }}
            >
              {home.seeMorning}
            </button>
          </>
        ) : null}
        {chips.length === 0 && session.clock === "morning" && !session.pendingId ? (
          <>
            <p className="dock-note">{ui.actionSet}</p>
            <Link className="btn ghost" href="/home">
              {ui.backHome}
            </Link>
          </>
        ) : null}
      </div>
    </section>
  );
}

function actionChipIndex(coach: Script["coach"], nodeId: string) {
  return coach.nodes[nodeId]?.chips?.findIndex((chip) => chip.setAction === "lines") ?? -1;
}

function isInlineAction(pendingId: string | null, chip: { setAction?: string }) {
  return pendingId === "e7" && chip.setAction === "lines";
}

function standardAfter(message: Message, coach: Script["coach"]) {
  if (message.speaker !== "ramindu" || !message.nodeId) return null;
  for (const node of Object.values(coach.nodes)) {
    for (const chip of node.chips ?? []) {
      if (chip.goto === message.nodeId && chip.set?.standard) return chip.set.standard;
    }
  }
  return null;
}
