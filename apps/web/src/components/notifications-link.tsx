"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Notifications } from "@/lib/types";
import { Icon } from "./icons";

/** Sent by the notifications page once they are marked as read. */
export const NOTIFICATIONS_READ = "carelink:notifications-read";

/** With the number of unread ones, read again on each page. */
export function NotificationsLink({ className }: { className: string }) {
  const path = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let ignore = false;
    const load = () =>
      api<Notifications>("/notifications").then(
        (loaded) => !ignore && setUnread(loaded.unread),
        // Without an answer the link still works; only the number is missing.
        () => undefined,
      );
    void load();
    window.addEventListener(NOTIFICATIONS_READ, load);
    return () => {
      ignore = true;
      window.removeEventListener(NOTIFICATIONS_READ, load);
    };
  }, [path]);

  return (
    <Link href="/notifications" className={`relative ${className}`}>
      <Icon name="bell" className="size-6 lg:hidden" />
      {/* On phones only the bell shows; screen readers still get the word. */}
      <span className="max-lg:sr-only">Notifications</span>
      {unread > 0 && (
        // On phones, on the corner of the bell: the row must fit 320 px.
        <span className="rounded-full bg-[#0F766E] px-2 py-0.5 text-xs font-semibold text-white max-lg:absolute max-lg:top-0 max-lg:left-6 max-lg:px-1.5 lg:ml-1.5">
          {unread}
          <span className="sr-only">
            {unread === 1 ? " non lue" : " non lues"}
          </span>
        </span>
      )}
    </Link>
  );
}
