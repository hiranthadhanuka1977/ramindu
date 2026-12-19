"use client";

import { shorts } from "@/lib/content";
import { useSession, type ShortVote } from "@/lib/session";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type Short = (typeof shorts.items)[number];

export function ShortThumb({ short, onOpen }: { short: Short; onOpen: () => void }) {
  return (
    <button className="short-card" type="button" onClick={onOpen}>
      <video src={short.src} muted playsInline preload="metadata" />
      <span className="clip-veil" />
      <span className="clip-play" aria-hidden="true" />
      <span className="clip-time">{short.duration}</span>
      <span className="short-copy">
        <span className="kicker accent">{shorts.kicker}</span>
        <strong>{short.title}</strong>
      </span>
    </button>
  );
}

export function ShortsPlayer({
  reel,
  startId,
  onClose,
}: {
  reel: Short[];
  startId: string;
  onClose: () => void;
}) {
  const start = Math.max(
    0,
    reel.findIndex((item) => item.id === startId),
  );
  const [index, setIndex] = useState(start);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [instant, setInstant] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const wheelLock = useRef(0);
  const indexRef = useRef(start);
  const settling = useRef<0 | 1 | -1>(0);
  const short = reel[index];
  const { session, voteShort } = useSession();

  const playIndex = (nextIndex: number, restart: boolean) => {
    const videos = stageRef.current?.querySelectorAll("video") ?? [];
    videos.forEach((video, videoIndex) => {
      if (videoIndex === nextIndex) {
        if (restart) video.currentTime = 0;
        if (video.paused) void video.play().catch(() => undefined);
      } else {
        video.pause();
      }
    });
  };

  useEffect(() => {
    playIndex(index, false);
  }, [index]);

  useLayoutEffect(() => {
    if (!instant) return;
    const frame = requestAnimationFrame(() => setInstant(false));
    return () => cancelAnimationFrame(frame);
  }, [instant]);

  const slideHeight = () => stageRef.current?.clientHeight ?? window.innerHeight;

  const settle = (direction: 1 | -1) => {
    if (settling.current) return;
    const next = indexRef.current + direction;
    if (next < 0 || next >= reel.length) {
      setOffset(0);
      return;
    }
    settling.current = direction;
    setDragging(false);
    playIndex(next, true);
    setOffset(direction === 1 ? -slideHeight() : slideHeight());
  };

  const finishSettle = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    const direction = settling.current;
    if (!direction) return;
    settling.current = 0;
    const next = indexRef.current + direction;
    indexRef.current = next;
    setInstant(true);
    setIndex(next);
    setOffset(0);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowUp") settle(1);
      if (event.key === "ArrowDown") settle(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!short) return null;

  return (
    <div
      ref={stageRef}
      className="shorts-stage"
      role="dialog"
      aria-label={short.title}
      onScroll={(event) => {
        event.currentTarget.scrollTop = 0;
      }}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        if (settling.current) return;
        startY.current = event.clientY;
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (startY.current === null) return;
        setOffset(event.clientY - startY.current);
      }}
      onPointerUp={(event) => {
        if (startY.current === null) return;
        const delta = event.clientY - startY.current;
        startY.current = null;
        setDragging(false);
        if (Math.abs(delta) < 12) {
          const video = stageRef.current?.querySelectorAll("video")[indexRef.current];
          if (video) video.muted = !video.muted;
          setOffset(0);
          return;
        }
        if (delta < -64) settle(1);
        else if (delta > 64) settle(-1);
        else setOffset(0);
      }}
      onPointerCancel={() => {
        startY.current = null;
        setDragging(false);
        if (!settling.current) setOffset(0);
      }}
      onWheel={(event) => {
        const now = Date.now();
        if (now - wheelLock.current < 450) return;
        if (Math.abs(event.deltaY) < 24) return;
        wheelLock.current = now;
        settle(event.deltaY > 0 ? 1 : -1);
      }}
    >
      <div
        className={dragging || instant ? "shorts-track is-dragging" : "shorts-track"}
        style={{ transform: `translate3d(0, ${offset}px, 0)` }}
        onTransitionEnd={finishSettle}
      >
        {reel.map((item, itemIndex) => (
          <div
            key={item.id}
            className="shorts-slide"
            style={{ transform: `translate3d(0, ${(itemIndex - index) * 100}%, 0)` }}
          >
            <video src={item.src} playsInline loop muted preload="auto" />
            <div className="shorts-votes">
              <VoteButton
                vote="up"
                label={shorts.like}
                active={session.shortVotes[item.id] === "up"}
                onVote={() => voteShort(item.id, "up")}
              />
              <VoteButton
                vote="down"
                label={shorts.dislike}
                active={session.shortVotes[item.id] === "down"}
                onVote={() => voteShort(item.id, "down")}
              />
            </div>
            <div className="shorts-copy">
              <p className="kicker accent">{shorts.kicker}</p>
              <strong>{item.title}</strong>
              <p>{shorts.hint}</p>
            </div>
          </div>
        ))}
      </div>
      <button className="shorts-close" type="button" onClick={onClose}>
        {shorts.close}
      </button>
    </div>
  );
}

function VoteButton({
  vote,
  label,
  active,
  onVote,
}: {
  vote: ShortVote;
  label: string;
  active: boolean;
  onVote: () => void;
}) {
  return (
    <button
      className={active ? "shorts-vote is-on" : "shorts-vote"}
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onVote}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {vote === "up" ? (
          <path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.3l.9-4.6.1-.5c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6C6.2 8 6 8.5 6 9v10c0 1.1.9 2 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7c.1-.2.2-.5.2-.8v-2z" />
        ) : (
          <path d="M22 3h-4v12h4V3zM2 14c0 1.1.9 2 2 2h6.3l-.9 4.6-.1.5c0 .4.2.8.4 1.1L10.8 23l6.6-6.6c.4-.4.6-.9.6-1.4V5c0-1.1-.9-2-2-2H7c-.8 0-1.5.5-1.8 1.2l-3 7c-.1.2-.2.5-.2.8v2z" />
        )}
      </svg>
    </button>
  );
}
