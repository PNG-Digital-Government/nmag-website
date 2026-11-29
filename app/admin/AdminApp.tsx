"use client";

import { signOut } from "aws-amplify/auth";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { whoAmI } from "@/lib/admin/client";
import { ROLE_LABEL, canOpen, topRole, type Role, type Screen } from "@/lib/admin/roles";
import { useIdleSignOut } from "@/lib/admin/use-idle-sign-out";
import {
  AlertsScreen,
  BookingsScreen,
  ContentScreen,
  FooterScreen,
  HeaderScreen,
  HomepageScreen,
  IdentityScreen,
  MessagesScreen,
  PagesScreen,
  SiteModeScreen,
  WidgetsScreen,
} from "@/components/admin/screens";
import { ActivityScreen, BackupScreen, Dashboard, TrashScreen, UsersScreen } from "@/components/admin/system";
import css from "./admin.module.css";

/** Sidebar, grouped as in the approved demo's Admin Panel. */
const NAV: { group: string; items: [Screen, string][] }[] = [
  {
    group: "Site",
    items: [
      ["dashboard", "Dashboard"],
      ["homepage", "Homepage"],
      ["content", "Content"],
      ["pages", "Pages & Visit Info"],
    ],
  },
  {
    group: "Inbox",
    items: [
      ["messages", "Messages"],
      ["bookings", "Visit bookings"],
    ],
  },
  {
    group: "Design",
    items: [
      ["identity", "Identity"],
      ["header", "Header & Menu"],
      ["footer", "Footer"],
      ["widgets", "Widgets"],
      ["mode", "Site Mode"],
    ],
  },
  {
    group: "System",
    items: [
      ["users", "Users"],
      ["alerts", "Email alerts"],
      ["trash", "Trash"],
      ["activity", "Activity"],
      ["backup", "Backup"],
    ],
  },
];

const TITLES = Object.fromEntries(NAV.flatMap((g) => g.items)) as Record<Screen, string>;

type Session = { state: "checking" } | { state: "noRole"; email: string } | { state: "ready"; email: string; role: Role };

export function AdminApp() {
  const router = useRouter();
  const [session, setSession] = useState<Session>({ state: "checking" });
  const [screen, setScreen] = useState<Screen>("dashboard");

  const toSignIn = useCallback(() => router.replace("/admin/login"), [router]);
  useIdleSignOut(toSignIn);

  useEffect(() => {
    whoAmI()
      .then(({ email, groups, idToken }) => {
        if (!idToken) return toSignIn();
        const role = topRole(groups);
        setSession(role ? { state: "ready", email, role } : { state: "noRole", email });
      })
      .catch(toSignIn);
  }, [toSignIn]);

  // Keep the open screen in the address (#content), so Back and reloads work.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1) as Screen;
      if (h && h in TITLES) setScreen(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const go = (s: Screen) => {
    window.location.hash = s;
    setScreen(s);
  };

  async function onSignOut() {
    await signOut();
    toSignIn();
  }

  if (session.state === "checking") {
    return (
      <main className={css.narrow} aria-busy="true">
        <p className={css.help}>Checking your sign-in…</p>
      </main>
    );
  }
  if (session.state === "noRole") {
    return (
      <main className={css.narrow}>
        <section className={css.panel}>
          <h1>No role yet</h1>
          <p>{session.email} is signed in but hasn&apos;t been given a role. Ask an Administrator to set one in Admin → Users.</p>
          <button className="btn btn-primary btn-sm" type="button" onClick={() => void onSignOut()}>
            Sign out
          </button>
        </section>
      </main>
    );
  }

  const { role, email } = session;
  const current: Screen = canOpen(role, screen) ? screen : "dashboard";

  const SCREENS: Record<Screen, ReactNode> = {
    dashboard: <Dashboard role={role} email={email} go={go} />,
    homepage: <HomepageScreen role={role} />,
    content: <ContentScreen role={role} />,
    pages: <PagesScreen role={role} />,
    messages: <MessagesScreen role={role} />,
    bookings: <BookingsScreen role={role} />,
    identity: <IdentityScreen role={role} />,
    header: <HeaderScreen role={role} />,
    footer: <FooterScreen role={role} />,
    widgets: <WidgetsScreen role={role} />,
    mode: <SiteModeScreen role={role} />,
    users: <UsersScreen role={role} email={email} />,
    alerts: <AlertsScreen role={role} />,
    trash: <TrashScreen />,
    activity: <ActivityScreen />,
    backup: <BackupScreen role={role} />,
  };

  return (
    <div className={css.admin}>
      <a className="skip" href="#admin-main">
        Skip to content
      </a>
      <aside className={css.side} aria-label="Admin sections">
        <div className={css.brand}>
          <Image src="/images/nmag-seal.webp" alt="" width={38} height={38} />
          <b>
            NMAG
            <br />
            <small>Admin Panel</small>
          </b>
        </div>
        <nav>
          {NAV.map((g) => {
            const items = g.items.filter(([id]) => canOpen(role, id));
            if (!items.length) return null;
            return (
              <div key={g.group}>
                <div className={css.grp}>{g.group}</div>
                {items.map(([id, label]) => (
                  <button key={id} type="button" aria-current={current === id ? "page" : undefined} onClick={() => go(id)}>
                    {label}
                  </button>
                ))}
              </div>
            );
          })}
        </nav>
      </aside>
      <main className={css.main} id="admin-main" tabIndex={-1}>
        <div className={css.top}>
          <div>
            <div className="eyebrow">Admin Panel · {ROLE_LABEL[role]}</div>
            <h1>{TITLES[current]}</h1>
          </div>
          <div className={css.actions}>
            <Link className="btn btn-outline btn-sm" href="/" target="_blank" rel="noopener">
              View site ↗
            </Link>
            <button className="btn btn-primary btn-sm" type="button" onClick={() => void onSignOut()}>
              Sign out
            </button>
          </div>
        </div>
        {SCREENS[current]}
      </main>
    </div>
  );
}
