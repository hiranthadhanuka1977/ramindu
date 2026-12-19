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
  dismissOnSwipeDown = false,
  onDismissStart,
}: {
  reel: Short[];
  startId: string;
  onClose: () => void;
  dismissOnSwipeDown?: boolean;
  onDismissStart?: () => void;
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
  const lastY = useRef<number | null>(null);
  const wheelLock = useRef(0);
  const indexRef = useRef(start);
  const settling = useRef<0 | 1 | -1>(0);
  const dismissing = useRef(false);
  const dismissTimer = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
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
    if (event.propertyName !== "transform") return;
    if (dismissing.current) {
      if (event.target !== stageRef.current) return;
      finishDismiss();
      return;
    }
    if (event.target !== event.currentTarget) return;
    const direction = settling.current;
    if (!direction) return;
    settling.current = 0;
    const next = indexRef.current + direction;
    indexRef.current = next;
    setInstant(true);
    setIndex(next);
    setOffset(0);
  };

  const finishDismiss = () => {
    if (!dismissing.current) return;
    dismissing.current = false;
    window.clearTimeout(dismissTimer.current);
    onCloseRef.current();
  };

  const dismissDown = () => {
    if (settling.current || dismissing.current) return;
    dismissing.current = true;
    setDragging(false);
    onDismissStart?.();
    setOffset(slideHeight());
    window.clearTimeout(dismissTimer.current);
    dismissTimer.current = window.setTimeout(finishDismiss, 380);
  };

  const endGesture = (clientY: number, allowTap: boolean) => {
    if (startY.current === null) return;
    const delta = clientY - startY.current;
    startY.current = null;
    lastY.current = null;
    setDragging(false);
    if (Math.abs(delta) < 12) {
      if (allowTap) {
        const video = stageRef.current?.querySelectorAll("video")[indexRef.current];
        if (video) video.muted = !video.muted;
      }
      setOffset(0);
      return;
    }
    if (delta < -64) settle(1);
    else if (delta > 48 && dismissOnSwipeDown && indexRef.current === 0) dismissDown();
    else if (delta > 64) settle(-1);
    else setOffset(0);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key === "ArrowUp") settle(1);
      if (event.key === "ArrowDown") {
        if (dismissOnSwipeDown && indexRef.current === 0) dismissDown();
        else settle(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    return () => window.clearTimeout(dismissTimer.current);
  }, []);

  if (!short) return null;

  const stageShift = dismissOnSwipeDown && index === 0 ? Math.max(0, offset) : 0;
  const trackShift = stageShift ? 0 : offset;

  return (
    <div
      ref={stageRef}
      className={dismissOnSwipeDown && index === 0 ? "shorts-stage is-dismissable" : "shorts-stage"}
      style={stageShift ? { transform: `translate3d(0, ${stageShift}px, 0)` } : undefined}
      onTransitionEnd={finishSettle}
      role="dialog"
      aria-label={short.title}
      onScroll={(event) => {
        event.currentTarget.scrollTop = 0;
      }}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        if (settling.current || dismissing.current) return;
        startY.current = event.clientY;
        lastY.current = event.clientY;
        setDragging(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* Synthetic pointer events have no active pointer to capture. */
        }
      }}
      onPointerMove={(event) => {
        if (startY.current === null) return;
        lastY.current = event.clientY;
        setOffset(event.clientY - startY.current);
      }}
      onPointerUp={(event) => {
        endGesture(event.clientY, true);
      }}
      onPointerCancel={() => {
        endGesture(lastY.current ?? startY.current ?? 0, false);
      }}
      onWheel={(event) => {
        const now = Date.now();
        if (now - wheelLock.current < 450) return;
        if (Math.abs(event.deltaY) < 24) return;
        if (dismissing.current || settling.current) return;
        wheelLock.current = now;
        if (event.deltaY < 0 && dismissOnSwipeDown && indexRef.current === 0) {
          dismissDown();
          return;
        }
        settle(event.deltaY > 0 ? 1 : -1);
      }}
    >
      <div
        className={dragging || instant ? "shorts-track is-dragging" : "shorts-track"}
        style={{ transform: `translate3d(0, ${trackShift}px, 0)` }}
        onTransitionEnd={stageShift ? undefined : finishSettle}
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
