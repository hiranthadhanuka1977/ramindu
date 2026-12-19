"use client";

import { event, ui } from "@/lib/content";
import Link from "next/link";

export function EventScreen() {
  return (
    <section className="view">
      <header className="topbar">
        <Link className="back" href="/home">
          {ui.back}
        </Link>
        <p className="kicker">{event.kicker}</p>
        <h1 className="screen-title">{event.title}</h1>
      </header>
      <div className="scroll pad">
        <div className="event-hero">
          <img src={event.photo} alt={event.photoAlt} />
          <span className="event-free">{event.price}</span>
        </div>
        <p className="lede">{event.summary}</p>
        <dl className="event-facts">
          <div>
            <dt>Date</dt>
            <dd>{event.date}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{event.time}</dd>
          </div>
          <div>
            <dt>Venue</dt>
            <dd>{event.venue}</dd>
          </div>
          <div>
            <dt>Entry</dt>
            <dd>{event.price}</dd>
          </div>
        </dl>
        <ul className="event-notes">
          {event.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
