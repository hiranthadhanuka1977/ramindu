"use client";

import { ShortsPlayer, type Short } from "@/components/ShortsPlayer";
import { event, shorts, ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function HomeScreen() {
  const router = useRouter();
  const { session, setClock, enterMode } = useSession();
  const { home } = useScript();
  const started = session.messages.some((message) => message.speaker === "kasun");
  const block = !session.actionId
    ? session.burningMatter
      ? home.mid
      : home.before
    : session.clock === "morning"
      ? home.morning
      : home.after;
  const lead = shorts.items[0] as Short;
  const feedRef = useRef<HTMLDivElement>(null);
  const shortRef = useRef<HTMLButtonElement>(null);
  const holdOpen = useRef(false);
  const [watching, setWatching] = useState(false);

  const openMode = (mode: "goal" | "talk") => {
    enterMode(mode);
    router.push("/coach");
  };

  const openShort = () => {
    holdOpen.current = true;
    setWatching(true);
  };

  const closeShort = () => {
    setWatching(false);
    holdOpen.current = true;
    feedRef.current?.scrollTo({ top: 0 });
    requestAnimationFrame(() => {
      if ((feedRef.current?.scrollTop ?? 0) <= 16) holdOpen.current = false;
    });
  };

  const onFeedScroll = () => {
    const feed = feedRef.current;
    const card = shortRef.current;
    if (!feed || !card || watching) return;
    if (holdOpen.current) {
      if (feed.scrollTop <= 16) holdOpen.current = false;
      return;
    }
    const feedTop = feed.getBoundingClientRect().top;
    const cardTop = card.getBoundingClientRect().top;
    if (feed.scrollTop > 48 && cardTop <= feedTop + 16) openShort();
  };

  useEffect(() => {
    const video = shortRef.current?.querySelector("video");
    if (!video) return;
    video.pause();
    if (!watching) video.currentTime = 0;
  }, [watching]);

  return (
    <section className="view">
      <div className="scroll home-feed" ref={feedRef} onScroll={onFeedScroll}>
        <div className="home-banner">
          <Link className="event-banner" href="/event">
            <img src={event.photo} alt="" />
            <span className="event-banner-copy">
              <span className="event-banner-top">
                <span className="kicker">{event.kicker}</span>
                <span className="event-free">{event.price}</span>
              </span>
              <strong>{event.title}</strong>
              <span>{event.date}</span>
              <span>{event.time}</span>
              <span>{event.venue}</span>
            </span>
          </Link>
        </div>
        <button className="home-short" type="button" ref={shortRef} onClick={openShort}>
          <video src={lead.src} muted loop playsInline preload="metadata" />
          <span className="clip-veil" />
          <span className="clip-time">{lead.duration}</span>
          <span className="home-short-copy">
            <span className="kicker accent">{shorts.kicker}</span>
            <strong>{lead.title}</strong>
            <span>{shorts.homeHint}</span>
          </span>
        </button>
      </div>
      {watching ? (
        <ShortsPlayer reel={shorts.items as Short[]} startId={lead.id} onClose={closeShort} />
      ) : null}
      {session.modeChosen ? (
        <div className="dock">
          <HomeLead block={block} showWhen={Boolean(session.actionId)} clock={session.clock} onClock={setClock} />
          <button className="btn primary" type="button" onClick={() => router.push("/coach")}>
            {started || session.talkMessages.length > 0 ? home.continue : home.talk}
          </button>
        </div>
      ) : (
        <div className="dock modes">
          <HomeLead block={block} showWhen={Boolean(session.actionId)} clock={session.clock} onClock={setClock} />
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
    </section>
  );
}

function HomeLead({
  block,
  showWhen,
  clock,
  onClock,
}: {
  block: { kicker: string; line: string };
  showWhen: boolean;
  clock: "evening" | "morning";
  onClock: (clock: "evening" | "morning") => void;
}) {
  return (
    <>
      <div className="home-head">
        <p className="kicker">{block.kicker}</p>
        {showWhen ? (
          <div className="when" role="group" aria-label="When">
            <button
              type="button"
              className={clock === "evening" ? "on" : ""}
              onClick={() => onClock("evening")}
            >
              Evening
            </button>
            <button
              type="button"
              className={clock === "morning" ? "on" : ""}
              onClick={() => onClock("morning")}
            >
              Morning
            </button>
          </div>
        ) : null}
      </div>
      <h1 className="display home-line">{block.line}</h1>
    </>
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
