"use client";

import { ui } from "@/lib/content";
import { useSession } from "@/lib/session";
import { useScript } from "@/lib/useScript";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function PracticeNotices() {
  const pathname = usePathname();
  const { session, markNoticesRead } = useSession();
  const { practices } = useScript();
  const [open, setOpen] = useState(false);
  const unread = session.notices.some((notice) => !notice.read);
  const items = [...session.notices].reverse();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const toggle = () => {
    setOpen((current) => {
      const next = !current;
      if (next) markNoticesRead();
      return next;
    });
  };

  return (
    <div className="notice-bar">
      <button
        type="button"
        className="notice-bell"
        aria-label={ui.notices}
        aria-expanded={open}
        onClick={toggle}
      >
        <BellIcon />
        {unread ? <span className="notice-dot" /> : null}
      </button>
      {open ? (
        <div className="notice-panel" role="dialog" aria-label={ui.notices}>
          <p className="kicker">{ui.notices}</p>
          {items.length === 0 ? <p className="muted">{ui.noticesEmpty}</p> : null}
          {items.length > 0 ? (
            <ul>
              {items.map((notice) => {
                const card = practices.cards.find((item) => item.id === notice.practiceId);
                return (
                  <li key={notice.id}>
                    <Link href={`/practice/${notice.practiceId}`} onClick={() => setOpen(false)}>
                      <strong>{card?.title ?? ui.practiceTitle}</strong>
                      <span>{ui.noticeAdded}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3a6 6 0 0 0-6 6v3.2L4.4 15.2A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .8-1.8L18 12.2V9a6 6 0 0 0-6-6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 17a2.5 2.5 0 0 0 5 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
