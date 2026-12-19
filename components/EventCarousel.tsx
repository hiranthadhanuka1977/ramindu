"use client";

import { events, ui, type EventItem } from "@/lib/content";
import Link from "next/link";
import { useRef, useState, type MouseEvent } from "react";

export function EventCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);
  const dragged = useRef(false);
  const [index, setIndex] = useState(0);

  const goTo = (next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(events.length - 1, next));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
    setIndex(clamped);
  };

  const onScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    setIndex(Math.round(track.scrollLeft / track.clientWidth));
  };

  return (
    <div className="event-carousel" aria-roledescription="carousel" aria-label={ui.events}>
      <div
        className="event-track"
        ref={trackRef}
        onScroll={onScroll}
        onPointerDown={(pointer) => {
          startX.current = pointer.clientX;
          dragged.current = false;
        }}
        onPointerMove={(pointer) => {
          if (startX.current === null) return;
          if (Math.abs(pointer.clientX - startX.current) > 8) dragged.current = true;
        }}
        onPointerUp={() => {
          startX.current = null;
        }}
      >
        {events.map((item) => (
          <EventSlide
            key={item.id}
            item={item}
            onNavigate={(click) => {
              if (dragged.current) click.preventDefault();
            }}
          />
        ))}
      </div>
      <div className="event-dots" role="tablist" aria-label={ui.events}>
        {events.map((item, itemIndex) => (
          <button
            key={item.id}
            className={itemIndex === index ? "event-dot is-on" : "event-dot"}
            type="button"
            role="tab"
            aria-label={item.title}
            aria-selected={itemIndex === index}
            onClick={() => goTo(itemIndex)}
          />
        ))}
      </div>
    </div>
  );
}

function EventSlide({
  item,
  onNavigate,
}: {
  item: EventItem;
  onNavigate: (click: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <Link className="event-banner" href={`/event/${item.id}`} onClick={onNavigate}>
      <img src={item.photo} alt="" style={{ objectPosition: item.photoPosition }} />
      <span className="event-banner-copy">
        <span className="event-banner-top">
          <span className="kicker">{item.kicker}</span>
          {item.price ? <span className="event-free">{item.price}</span> : null}
        </span>
        <strong>{item.title}</strong>
        <span>{item.date}</span>
        {item.time ? <span>{item.time}</span> : null}
        <span>{item.venue}</span>
      </span>
    </Link>
  );
}
