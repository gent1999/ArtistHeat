'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

// The admin frame shared by the (dashboard) and finance layouts. On desktop
// (lg and up) the sidebar stays pinned on the left, as before. Below lg it
// becomes a slide-out drawer opened from the menu button in the top bar, so
// on a phone the page gets the full screen width.
export function AdminShell({
  sidebar,
  header,
  belowHeader,
  children,
}: {
  sidebar: React.ReactNode;
  /** Shown on the right of the top bar at every size (e.g. the article count). */
  header?: React.ReactNode;
  /** Extra phone/tablet-only row under the top bar (e.g. Finance's tabs). */
  belowHeader?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // The drawer remembers the page it was opened on, so following a link in
  // it (a new pathname) closes it without an extra effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean | ((v: boolean) => boolean)) =>
    setOpenOn((prev) => {
      const value = typeof next === 'function' ? next(prev === pathname) : next;
      return value ? pathname : null;
    });

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => mq.matches && setOpenOn(null);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden">
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-neutral-900/40 transition-opacity duration-200 lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(17rem,85vw)] shrink-0 flex-col border-r border-neutral-200 bg-white transition-[transform,visibility] duration-200 lg:static lg:visible lg:z-auto lg:h-dvh lg:w-60 lg:translate-x-0 lg:transition-none ${
          open ? 'visible translate-x-0 shadow-2xl' : 'invisible -translate-x-full'
        }`}
      >
        {sidebar}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header
          className={`flex shrink-0 items-center gap-3 border-b border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-500 sm:px-6 ${
            header ? '' : 'lg:hidden'
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="admin-sidebar"
            className="-ml-1 grid h-9 w-9 shrink-0 place-items-center text-neutral-700 hover:bg-neutral-100 hover:text-red-600 lg:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Link href="/admin" className="shrink-0 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="ArtistHeat" className="h-6 w-auto" />
          </Link>
          {header ? <div className="ml-auto lg:ml-0">{header}</div> : null}
        </header>
        {belowHeader}
        <main className="min-w-0 flex-1 overflow-y-auto bg-neutral-50 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
