"use client";

import { gifts } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";
import { useRouter } from "next/navigation";

export function GiftSheet() {
  const { giftNotice, dismissGift } = useSession();
  const { practices } = useScript();
  const router = useRouter();
  if (!giftNotice) return null;
  const gift = gifts.items.find((item) => item.id === giftNotice);
  if (!gift) return null;

  const keep = () => {
    dismissGift();
    router.push("/library?shelf=included");
  };

  return (
    <div className="sheet-wrap">
      <button className="scrim" type="button" aria-label="Close" onClick={dismissGift} />
      <div className="sheet gift-sheet" role="dialog" aria-labelledby="gift-title">
        <div className="clip sheet-clip">
          <img src={gift.poster} alt="" />
          <span className="clip-veil" />
          <span className="clip-play" aria-hidden="true" />
          <span className="clip-time">{gift.duration}</span>
        </div>
        <p className="kicker accent">{gifts.kicker}</p>
        <p className="gift-shelf">{gifts.shelf}</p>
        <h2 id="gift-title" className="sheet-title">
          {gift.title}
        </h2>
        <p className="gift-source">{gift.source}</p>
        <p className="body">{gift.body}</p>
        <p className="measure">{gifts.lead}</p>
        <button className="btn primary" type="button" onClick={keep}>
          {gifts.keep}
        </button>
        {giftNotice === "bigger" ? (
          <button
            className="btn ghost"
            type="button"
            onClick={() => {
              dismissGift();
              router.push("/coach");
            }}
          >
            {practices.bigger.handoff}
          </button>
        ) : null}
      </div>
    </div>
  );
}
