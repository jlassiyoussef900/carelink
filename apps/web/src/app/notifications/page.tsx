import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { NotificationList } from "./notification-list";

export const metadata: Metadata = { title: "Notifications | CareLink" };

export default function NotificationsPage() {
  return (
    <RequireAuth>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Notifications</h1>
          <NotificationList />
        </div>
      </main>
    </RequireAuth>
  );
}
