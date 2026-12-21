"use client";

import { EventCarousel } from "@/components/EventCarousel";
import { ShortsPlayer, type Short } from "@/components/ShortsPlayer";
import { shorts, ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function HomeScreen() {
  const router = useRouter();
  const { session, enterMode } = useSession();
  const { home } = useScript();
  const started = session.messages.some((message) => message.speaker === "kasun");
  const block = !session.actionId
    ? session.burningMatter
      ? home.mid
      : home.before
    : session.messages.some((message) => message.nodeId === "m1")
      ? home.morning
      : home.after;
  const lead = shorts.items[0] as Short;
  const feedRef = useRef<HTMLDivElement>(null);
  const shortRef = useRef<HTMLButtonElement>(null);
  const holdOpen = useRef(false);
  const [watching, setWatching] = useState(false);
  const [meetOpen, setMeetOpen] = useState(!session.modeChosen);

  const openMode = (mode: "goal" | "talk") => {
    enterMode(mode);
    router.push("/coach");
  };

  const openCoach = () => {
    if (!session.modeChosen) {
      setMeetOpen(true);
      return;
    }
    router.push("/coach");
  };

  const openShort = () => {
    holdOpen.current = true;
    setWatching(true);
  };

  const restoreFeed = () => {
    holdOpen.current = true;
    feedRef.current?.scrollTo({ top: 0 });
  };

  const closeShort = () => {
    setWatching(false);
    restoreFeed();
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
      <div className="home-stage">
        <div className="scroll home-feed" ref={feedRef} onScroll={onFeedScroll}>
          <div className="home-banner">
            <EventCarousel />
            <h2 className="home-inspire">{shorts.inspire}</h2>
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
        {watching ? null : (
          <span className="home-short-cue" aria-hidden="true">
            <ScrollUpIcon />
          </span>
        )}
      </div>
      {watching ? (
        <ShortsPlayer
          reel={shorts.items as Short[]}
          startId={lead.id}
          onClose={closeShort}
          onDismissStart={restoreFeed}
          dismissOnSwipeDown
        />
      ) : null}
      <div className="dock">
        <HomeLead block={block} />
        <button className="btn primary" type="button" onClick={openCoach}>
          {started || session.talkMessages.length > 0 ? home.continue : home.talk}
        </button>
      </div>
      {meetOpen && !session.modeChosen ? (
        <div className="meet-gate" role="dialog" aria-modal="true" aria-label={ui.modesLead}>
          <button className="meet-close" type="button" onClick={() => setMeetOpen(false)}>
            {ui.close}
          </button>
          <HomeLead block={block} />
          <div className="modes">
            <p className="kicker">{ui.modesLead}</p>
            <button className="mode goal" type="button" onClick={() => openMode("goal")}>
              <span className="mode-top">
                <span className="kicker">{ui.goalModeKicker}</span>
                <Chevron />
              </span>
              <strong>{ui.goalModeTitle}</strong>
              <span className="mode-body">{ui.goalModeBody}</span>
            </button>
            <button className="mode talk" type="button" onClick={() => openMode("talk")}>
              <span className="mode-top">
                <span className="kicker">{ui.talkModeKicker}</span>
                <Chevron />
              </span>
              <strong>{ui.talkModeTitle}</strong>
              <span className="mode-body">{ui.talkModeBody}</span>
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function HomeLead({ block }: { block: { kicker: string; line: string } }) {
  return (
    <>
      <div className="home-head">
        <p className="kicker">{block.kicker}</p>
      </div>
      <h1 className="display home-line">{block.line}</h1>
    </>
  );
}

function Chevron() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 5l7 7-7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ScrollUpIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 19V5M6.5 10.5L12 5l5.5 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
