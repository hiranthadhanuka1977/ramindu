"use client";

import { practiceOpen, ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { useEffect, useState } from "react";

export function PracticeRunner({ id }: { id: string }) {
  const { practices } = useScript();
  const card = practices.cards.find((item) => item.id === id);
  const { session } = useSession();
  if (!card) {
    return (
      <section className="view pad">
        <Link href="/practice" className="back">
          {ui.back}
        </Link>
        <p>This practice is not in the session.</p>
      </section>
    );
  }
  if (!practiceOpen(card.id, session)) {
    return (
      <section className="view pad">
        <Link href="/practice" className="back">
          {ui.back}
        </Link>
        <h1 className="display">{card.title}</h1>
        <p className="lede">{ui.practiceEarly}</p>
      </section>
    );
  }
  if (card.locked) {
    return (
      <section className="view pad">
        <Link href="/practice" className="back">
          {ui.back}
        </Link>
        <p className="kicker">{ui.coming}</p>
        <h1 className="display">{card.title}</h1>
        <p className="lede">{card.summary}</p>
      </section>
    );
  }
  return (
    <section className="view">
      <header className="topbar">
        <Link href="/practice" className="back">
          {ui.back}
        </Link>
        <h1 className="screen-title">{card.title}</h1>
      </header>
      <div className="scroll pad">
        {id === "bigger" ? <Bigger /> : null}
        {id === "barrier" ? <Barrier /> : null}
        {id === "standard" ? <Standard /> : null}
        {id === "breaths" ? <Breaths /> : null}
      </div>
    </section>
  );
}

function Bigger() {
  const { practices } = useScript();
  const data = practices.bigger;
  const { session, setFirstLine, completePractice } = useSession();
  const [line, setLine] = useState(session.firstLine ?? "");

  const save = () => {
    const value = line.trim();
    if (!value) return;
    setFirstLine(value);
    completePractice("bigger");
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {data.lesson.map((paragraph) => (
        <p key={paragraph} className="lede">
          {paragraph}
        </p>
      ))}
      <label className="field">
        <span>{data.prompt}</span>
        <textarea value={line} onChange={(event) => setLine(event.target.value)} rows={4} />
      </label>
      <button
        className="chip"
        type="button"
        onClick={() => setLine(data.sample)}
      >
        {data.sampleChip}
      </button>
      <button className="btn primary block-gap" type="submit" disabled={!line.trim()}>
        {data.handoff}
      </button>
      <h2 className="subhead">The rest of the week</h2>
      <ul className="days">
        {data.days.map((day) => (
          <li key={day.n} className={day.open ? "day" : "day locked-row"}>
            <span>Day {day.n}</span>
            <span>{day.open ? day.title : ui.locked}</span>
          </li>
        ))}
      </ul>
    </form>
  );
}

function Barrier() {
  const { practices } = useScript();
  const data = practices.barrier;
  const { session, setBelief, completePractice } = useSession();
  const [step, setStep] = useState(0);
  const [said, setSaid] = useState<string[]>([]);
  const current = data.steps[step];
  const finished = step >= data.steps.length;

  return (
    <div>
      {said.map((line) => (
        <article key={line} className="bubble kasun tight">
          <p>{line}</p>
        </article>
      ))}
      {finished ? (
        <div className="stack">
          <p className="lede">{ui.saved}</p>
          <p className="card">{session.belief}</p>
          <Link className="btn ghost" href="/you">
            {ui.youTitle}
          </Link>
        </div>
      ) : (
        <>
          <article className="bubble ramindu tight">
            <p className="who">Ramindu</p>
            <p>{current.ask}</p>
          </article>
          <button
            className="chip"
            type="button"
            onClick={() => {
              setSaid((items) => [...items, current.chip]);
              if (current.saveAs) {
                setBelief(current.saveAs);
                completePractice("barrier");
              }
              setStep((value) => value + 1);
            }}
          >
            {current.chip}
          </button>
        </>
      )}
    </div>
  );
}

function Standard() {
  const { practices } = useScript();
  const data = practices.standard;
  const { session, setStandard, completePractice } = useSession();
  const [line, setLine] = useState(session.standard ?? "");
  const [saved, setSaved] = useState(session.practice.standard);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const value = line.trim();
        if (!value) return;
        setStandard(value);
        completePractice("standard");
        setSaved(true);
      }}
    >
      <p className="lede">{session.standard ? data.existing : data.prompt}</p>
      <label className="field">
        <span>{data.prompt}</span>
        <textarea value={line} onChange={(event) => setLine(event.target.value)} rows={4} />
      </label>
      <button className="chip" type="button" onClick={() => setLine(data.sample)}>
        {data.sampleChip}
      </button>
      <button className="btn primary block-gap" type="submit" disabled={!line.trim()}>
        {data.save}
      </button>
      {saved ? <p className="done-flag">{ui.saved}</p> : null}
    </form>
  );
}

function Breaths() {
  const { practices } = useScript();
  const data = practices.breaths;
  const { completePractice } = useSession();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (left === null || left <= 0) return;
    const id = window.setTimeout(() => setLeft((value) => (value === null ? value : value - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [left]);

  useEffect(() => {
    if (left === 0) completePractice("breaths");
  }, [left, completePractice]);

  const phase =
    left === null
      ? null
      : data.phases.find((item) => left > item.above)?.label ?? data.phases[data.phases.length - 1].label;

  return (
    <div className="breath-block">
      <p className="lede">{data.intro}</p>
      {left === null ? (
        <button className="btn primary" type="button" onClick={() => setLeft(data.seconds)}>
          {data.start}
        </button>
      ) : left > 0 ? (
        <div className="breath" aria-live="polite">
          <strong>{left}</strong>
          <span>{phase}</span>
        </div>
      ) : (
        <div className="stack">
          <p className="lede">{data.close}</p>
          <p className="done-flag">{ui.done}</p>
          <Link className="btn ghost" href="/practice">
            {ui.practiceTitle}
          </Link>
        </div>
      )}
    </div>
  );
}
