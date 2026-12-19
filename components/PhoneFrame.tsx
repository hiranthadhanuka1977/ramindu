"use client";

import { GiftSheet } from "@/components/GiftSheet";
import { PracticeNotices } from "@/components/PracticeNotices";
import { IconCoach, IconHome, IconLibrary, IconPractice, IconYou } from "@/components/Icons";
import { ui } from "@/lib/content";
import { useAuth } from "@/lib/auth";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ActionSheet } from "@/components/ActionSheet";

const tabs = [
  { href: "/home", label: ui.homeTitle, icon: IconHome },
  { href: "/coach", label: ui.coachTitle, icon: IconCoach },
  { href: "/practice", label: ui.practiceTitle, icon: IconPractice },
  { href: "/library", label: ui.libraryTitle, icon: IconLibrary },
  { href: "/you", label: ui.youTitle, icon: IconYou },
];

function isInside(pathname: string) {
  return (
    pathname === "/home" ||
    pathname.startsWith("/coach") ||
    pathname.startsWith("/practice") ||
    pathname.startsWith("/library") ||
    pathname.startsWith("/you") ||
    pathname.startsWith("/event")
  );
}

export function PhoneFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, session, sessionReady, openActionId } = useSession();
  const { ready: authReady, user } = useAuth();
  const inside = isInside(pathname);
  const authRoute = pathname === "/sign-in" || pathname === "/register";
  const needsAuth = inside || pathname === "/commit";

  useEffect(() => {
    if (!ready || !authReady || !sessionReady) return;
    if (needsAuth && !user) router.replace("/");
    else if (inside && user && !session.committed) router.replace("/commit");
    else if (pathname === "/commit" && user && session.committed) router.replace("/home");
    else if (pathname === "/sign-in" && user) {
      router.replace(session.committed ? "/home" : "/commit");
    } else if (pathname === "/register" && user) router.replace("/");
  }, [ready, authReady, sessionReady, needsAuth, inside, authRoute, user, session.committed, pathname, router]);

  const waiting =
    !ready ||
    !authReady ||
    !sessionReady ||
    (needsAuth && !user) ||
    (inside && Boolean(user) && !session.committed) ||
    (pathname === "/commit" && Boolean(user) && session.committed);
  const showTabs = ready && authReady && Boolean(user) && session.committed && inside;
  const landing = pathname === "/";
  const signIn = pathname === "/sign-in";
  const deviceClass = landing ? "device landing" : signIn ? "device signin" : "device";

  return (
    <div className="stage">
      <div className={deviceClass}>
        {showTabs ? <PracticeNotices /> : null}
        <main className="screen">
          {waiting ? (
            <div className="boot">
              <span>RANDENI</span>
            </div>
          ) : (
            children
          )}
          {openActionId ? <ActionSheet /> : null}
          <GiftSheet />
        </main>
        {showTabs ? (
          <nav className="tabs" aria-label="Primary">
            {tabs.map((tab) => {
              const active =
                pathname === tab.href ||
                (tab.href !== "/home" && pathname.startsWith(tab.href));
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={active ? "tab active" : "tab"}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon />
                  {tab.href === "/library" && session.library.length > 0 ? (
                    <span className="tab-count">{session.library.length}</span>
                  ) : null}
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
