"use client";

import { gifts, ui } from "@/lib/content";
import { useSession } from "@/lib/session";
import { useState } from "react";

type Gift = (typeof gifts.items)[number];

export function LibraryScreen() {
  const { session } = useSession();
  const [openId, setOpenId] = useState<string | null>(null);
  const owned = session.library
    .map((id) => gifts.items.find((item) => item.id === id))
    .filter((item): item is Gift => Boolean(item));
  const open = owned.find((item) => item.id === openId) ?? null;

  return (
    <section className="view library">
      <header className="topbar">
        <p className="kicker">{gifts.kicker}</p>
        <h1 className="screen-title">{ui.libraryTitle}</h1>
      </header>
      <div className="scroll pad">
        {owned.length === 0 ? (
          <p className="lede">{gifts.empty}</p>
        ) : (
          <div className="stack">
            {owned.map((gift) => (
              <ClipCard key={gift.id} gift={gift} onOpen={() => setOpenId(gift.id)} />
            ))}
          </div>
        )}
      </div>
      {open ? <ClipPlayer gift={open} onClose={() => setOpenId(null)} /> : null}
    </section>
  );
}

function ClipCard({ gift, onOpen }: { gift: Gift; onOpen: () => void }) {
  return (
    <button className="clip" type="button" onClick={onOpen}>
      <img src={gift.poster} alt="" />
      <span className="clip-veil" />
      <span className="clip-play" aria-hidden="true" />
      <span className="clip-time">{gift.duration}</span>
      <span className="clip-copy">
        <span className="kicker accent">{gifts.shelf}</span>
        <strong>{gift.title}</strong>
      </span>
    </button>
  );
}

function ClipPlayer({ gift, onClose }: { gift: Gift; onClose: () => void }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="player">
      <button className="back" type="button" onClick={onClose}>
        {ui.back}
      </button>
      <div className={playing ? "player-stage is-playing" : "player-stage"}>
        <img src={gift.poster} alt="" />
        <span className="clip-veil" />
        {playing ? null : (
          <button className="clip-play player-play" type="button" onClick={() => setPlaying(true)}>
            <span className="sr">{gifts.play}</span>
          </button>
        )}
        <span className="player-bar" aria-hidden="true">
          <span />
        </span>
      </div>
      <p className="kicker accent">{gifts.shelf}</p>
      <h2 className="sheet-title">{gift.title}</h2>
      <p className="gift-source">
        {gift.source} · {gift.duration}
      </p>
      {playing ? <p className="lede">{gift.body}</p> : null}
    </div>
  );
}
