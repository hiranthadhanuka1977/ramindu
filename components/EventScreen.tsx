"use client";

import { eventById, events, ui } from "@/lib/content";
import Link from "next/link";

export function EventScreen({ id }: { id?: string }) {
  const item = (id ? eventById(id) : events[0]) ?? events[0];

  return (
    <section className="view">
      <header className="topbar">
        <Link className="back" href="/home">
          {ui.back}
        </Link>
        <p className="kicker">{item.kicker}</p>
        <h1 className="screen-title">{item.title}</h1>
      </header>
      <div className="scroll pad">
        <div className="event-hero">
          <img src={item.photo} alt={item.photoAlt} style={{ objectPosition: item.photoPosition }} />
          {item.price ? <span className="event-free">{item.price}</span> : null}
        </div>
        <p className="lede">{item.summary}</p>
        <dl className="event-facts">
          <div>
            <dt>Date</dt>
            <dd>{item.date}</dd>
          </div>
          {item.time ? (
            <div>
              <dt>Time</dt>
              <dd>{item.time}</dd>
            </div>
          ) : null}
          <div>
            <dt>Venue</dt>
            <dd>{item.venue}</dd>
          </div>
          {item.host ? (
            <div>
              <dt>Host</dt>
              <dd>{item.host}</dd>
            </div>
          ) : null}
          {item.price ? (
            <div>
              <dt>Entry</dt>
              <dd>{item.price}</dd>
            </div>
          ) : null}
        </dl>
        <ul className="event-notes">
          {item.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
