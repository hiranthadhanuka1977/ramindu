"use client";

import { gifts, practiceOpen, ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession, type Session } from "@/lib/session";
import Link from "next/link";
import { useRouter } from "next/navigation";

const PRACTICE_KEYS = ["standard", "barrier", "bigger", "breaths"] as const;

export function StatusBoard() {
  const { session, showAction } = useSession();
  const { home } = useScript();

  return (
    <div className="you-status">
      <Standing />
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
    </div>
  );
}

function commitmentPercent(session: Session) {
  const showedUp =
    session.messages.some((message) => message.speaker === "kasun") ||
    session.talkMessages.some((message) => message.speaker === "kasun");
  const practicesDone = PRACTICE_KEYS.filter((key) => session.practice[key]).length;
  const morningAsked = session.messages.some((message) => message.nodeId === "m1");
  const morningKept = session.messages.some((message) => message.nodeId === "m2b" || message.nodeId === "m3b");
  const slipped = session.messages.some((message) => message.nodeId === "m2a");
  let percent = 0;
  if (showedUp) percent += 10;
  if (session.standard) percent += 15;
  if (session.actionId) percent += 15;
  if (session.actionStatus === "done") percent += 25;
  percent += practicesDone * 8;
  if (morningKept) percent += 3;
  const stalled =
    Boolean(session.actionId) &&
    session.actionStatus !== "done" &&
    (morningAsked || slipped);
  if (stalled) percent -= 20;
  return Math.max(0, Math.min(100, percent));
}

function commitmentBand(session: Session) {
  const practicesDone = PRACTICE_KEYS.filter((key) => session.practice[key]).length;
  const showedUp =
    session.messages.some((message) => message.speaker === "kasun") ||
    session.talkMessages.some((message) => message.speaker === "kasun");
  if (practicesDone === PRACTICE_KEYS.length && session.actionStatus === "done") return ui.commitmentDone;
  if (practicesDone > 0) return ui.commitmentPractice;
  if (session.actionStatus === "done") return ui.commitmentKept;
  if (session.actionId) return ui.commitmentNamed;
  if (session.standard) return ui.commitmentStandard;
  if (showedUp) return ui.commitmentPresent;
  return ui.commitmentPledge;
}

function Standing() {
  const router = useRouter();
  const { session, setClock, showAction, enterMode } = useSession();
  const { practices, actions } = useScript();
  const cards = practices.cards.filter((card) => !card.locked);
  const openPractice = cards.find((card) => {
    const key = card.id as (typeof PRACTICE_KEYS)[number];
    return practiceOpen(card.id, session) && !session.practice[key];
  });
  const goalStarted = session.messages.some((message) => message.speaker === "kasun");
  const talkDone = session.talkMessages.some((message) => message.nodeId === "t5" || message.nodeId === "t7");
  const morningStarted = session.messages.some((message) => message.nodeId === "m1");
  const percent = commitmentPercent(session);
  const received = gifts.items.filter((item) => session.library.includes(item.id));
  const lastGift = received.at(-1) ?? null;
  const nextGift = gifts.items.find((item) => !session.library.includes(item.id)) ?? null;
  const nextPractice = nextGift ? cards.find((card) => card.id === nextGift.id) : undefined;

  const goGoal = () => {
    enterMode("goal");
    router.push("/coach");
  };

  let next: { title: string; run: () => void } | null = null;
  if (session.actionId && session.actionStatus !== "done") {
    const actionId = session.actionId;
    next = {
      title: actions[actionId]?.title ?? ui.nextDo,
      run: () => showAction(actionId),
    };
  } else if (session.actionId && session.actionStatus === "done" && !morningStarted) {
    next = {
      title: ui.nextMorning,
      run: () => {
        enterMode("goal");
        setClock("morning");
        router.push("/coach");
      },
    };
  } else if (openPractice) {
    const practice = openPractice;
    next = {
      title: practice.title,
      run: () => router.push(`/practice/${practice.id}`),
    };
  } else if (!goalStarted && session.mode === "talk" && !talkDone) {
    next = {
      title: ui.nextTalk,
      run: () => {
        enterMode("talk");
        router.push("/coach");
      },
    };
  } else if (!goalStarted) {
    next = { title: ui.nextMeet, run: goGoal };
  } else if (!session.standard) {
    next = { title: ui.nextStandard, run: goGoal };
  } else if (!session.actionId) {
    next = { title: ui.nextAction, run: goGoal };
  } else if (session.mode === "talk" && !talkDone) {
    next = {
      title: ui.nextTalk,
      run: () => {
        enterMode("talk");
        router.push("/coach");
      },
    };
  }

  return (
    <div className="standing">
      <section className="stand-board" aria-label={ui.commitment}>
        <p className="kicker">{ui.commitment}</p>
        <p className="stand-score">
          <strong>{percent}%</strong>
        </p>
        <p className="stand-band">{commitmentBand(session)}</p>
        <div
          className="stand-meter"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label={ui.commitment}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
        {next ? (
          <button className="stand-next" type="button" onClick={next.run}>
            <span className="kicker">{ui.commitmentNext}</span>
            <strong>{next.title}</strong>
          </button>
        ) : (
          <p className="stand-held">{ui.commitmentHeld}</p>
        )}
      </section>
      <section className="gift-board" aria-label={ui.giftsTitle}>
        <div className="gift-head">
          <p className="kicker">{ui.giftsTitle}</p>
          <p className="gift-count">
            {received.length} {received.length === 1 ? ui.giftOne : ui.giftMany}
          </p>
        </div>
        {lastGift ? (
          <Link className="gift-row" href="/library">
            <span className="kicker">{ui.giftLast}</span>
            <strong>{lastGift.title}</strong>
            <span className="gift-meta">{lastGift.duration}</span>
          </Link>
        ) : null}
        {nextGift ? (
          <button
            className="gift-row is-next"
            type="button"
            onClick={() => {
              if (practiceOpen(nextGift.id, session)) router.push(`/practice/${nextGift.id}`);
              else goGoal();
            }}
          >
            <span className="kicker">{ui.giftNext}</span>
            <strong>{nextGift.title}</strong>
            <span className="gift-meta">{nextPractice?.title ?? nextGift.duration}</span>
          </button>
        ) : null}
      </section>
    </div>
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
