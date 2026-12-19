"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Notifications } from "@/lib/types";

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
    <Link href="/notifications" className={className}>
      Notifications
      {unread > 0 && (
        <span className="ml-1.5 rounded-full bg-[#0F766E] px-2 py-0.5 text-xs font-semibold text-white">
          {unread}
          <span className="sr-only">
            {unread === 1 ? " non lue" : " non lues"}
          </span>
        </span>
      )}
    </Link>
  );
}
