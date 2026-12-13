"use client";

import { phaseOf, talkCoach, ui, type Script } from "@/lib/content";
import { primeSpeech, speakRamindu, stopSpeech } from "@/lib/speak";
import { useScript } from "@/lib/useScript";
import { useSession, type Message } from "@/lib/session";
import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";

export function CoachScreen() {
  const { session, chooseChip, setClock, showAction, enterMode } = useSession();
  const { coach: goalCoach, home, profile } = useScript();
  const talking = session.mode === "talk";
  const coach = talking ? talkCoach(profile.name) : goalCoach;
  const awaiting = talking ? session.talkAwaiting : session.awaiting;
  const pendingId = talking ? session.talkPendingId : session.pendingId;
  const endRef = useRef<HTMLDivElement>(null);
  const visible = (talking ? session.talkMessages : session.messages).filter((message) =>
    talking || session.clock === "morning" ? true : message.phase === "evening",
  );
  const pending = pendingId ? coach.nodes[pendingId] : null;
  const chips =
    pendingId && pending && (talking || phaseOf(pendingId) === session.clock)
      ? (pending.chips ?? [])
      : [];
  const dockChips = chips
    .map((chip, index) => ({ chip, index }))
    .filter(({ chip }) => talking || !isInlineAction(pendingId, chip));
  const morningExists = session.messages.some((message) => message.nodeId === "m1");
  const heard = useRef<Set<string> | null>(null);
  const heardMode = useRef(session.mode);
  const raminduLines = visible.filter(
    (message) => message.kind === "say" && message.speaker !== "kasun",
  );
  const raminduKey = raminduLines.map((message) => message.id).join("|");
  const raminduRef = useRef(raminduLines);
  raminduRef.current = raminduLines;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [visible.length, session.clock, session.firstLine, awaiting]);

  useEffect(() => {
    const lines = raminduRef.current;
    if (heard.current === null || heardMode.current !== session.mode) {
      heardMode.current = session.mode;
      heard.current = new Set(lines.map((message) => message.id));
      return;
    }
    const fresh = lines.filter((message) => !heard.current?.has(message.id));
    fresh.forEach((message) => heard.current?.add(message.id));
    const latest = fresh.at(-1);
    if (latest) speakRamindu(latest.text);
  }, [raminduKey, session.mode]);

  useEffect(() => () => stopSpeech(), []);

  const answer = (nodeId: string, index: number) => {
    primeSpeech();
    chooseChip(nodeId, index);
  };

  return (
    <section className="view">
      <header className="topbar coach-head">
        <div>
          <p className="kicker">{talking ? ui.talkKicker : session.clock === "morning" ? ui.morning : ui.evening}</p>
          <h1 className="screen-title">{ui.coachTitle}</h1>
        </div>
        <div className="when" role="group" aria-label={ui.coachTitle}>
          <button
            type="button"
            className={talking ? "" : "on"}
            onClick={() => enterMode("goal")}
          >
            {ui.coachTitle}
          </button>
          <button type="button" className={talking ? "on" : ""} onClick={() => enterMode("talk")}>
            {ui.talkToggle}
          </button>
        </div>
      </header>
      <div className="scroll transcript">
        {!talking && session.firstLine ? (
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
              {!talking && message.nodeId === "e7" && pendingId === "e7" && !awaiting ? (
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
        {awaiting ? (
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
        {awaiting ? <p className="dock-note">Ramindu is replying</p> : null}
        {dockChips.length > 0 ? (
          <>
            <p className="dock-label">{ui.kasunReplies}</p>
            <div className="chips">
              {dockChips.map(({ chip, index }) => (
                <button
                  key={chip.label}
                  className="chip"
                  type="button"
                  onClick={() => answer(pendingId as string, index)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {talking && chips.length === 0 && !awaiting ? (
          <>
            <p className="dock-note">{ui.talkDone}</p>
            <Link className="btn ghost" href="/home">
              {ui.backHome}
            </Link>
          </>
        ) : null}
        {!talking && chips.length === 0 && session.clock === "evening" && session.actionId ? (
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
        {!talking && chips.length === 0 && session.clock === "morning" && !pendingId ? (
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
