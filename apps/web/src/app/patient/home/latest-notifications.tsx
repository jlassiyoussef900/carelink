import Link from "next/link";
import { Icon } from "@/components/icons";
import { card, cardTitle, link, muted } from "@/lib/doctor-theme";
import type { Notifications } from "@/lib/types";
import { SectionState } from "./section-state";

/** The newest unread ones. They are marked as read on their own page. */
export function LatestNotifications({
  data,
  failed,
  reload,
}: {
  data?: Notifications;
  failed: boolean;
  reload: () => void;
}) {
  const unread = (data?.notifications ?? [])
    .filter(({ readAt }) => !readAt)
    .slice(0, 3);
  return (
    <section aria-labelledby="news-title" className={card}>
      <h2 id="news-title" className={cardTitle}>
        Nouveautés
      </h2>
      {!data ? (
        <SectionState failed={failed} reload={reload} />
      ) : (
        <>
          {unread.length === 0 ? (
            <p className={`mt-3 ${muted}`}>Vous avez tout lu.</p>
          ) : (
            <ul className="mt-2 divide-y divide-[#E3E1D9]">
              {unread.map(({ id, content, person }) => (
                <li key={id} className="flex gap-3 py-3">
                  <Icon name="bell" className="size-6 text-[#0B6E4F]" />
                  <span className="min-w-0 break-words">
                    {person && (
                      <strong>
                        Pour {person.firstName} {person.lastName} :{" "}
                      </strong>
                    )}
                    {content}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3">
            <Link href="/notifications" className={link}>
              {data.unread > unread.length
                ? `Voir les ${data.unread} notifications non lues`
                : "Toutes les notifications"}
            </Link>
          </p>
        </>
      )}
    </section>
  );
}
