import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/require-auth";
import { narrowContainer, page } from "@/lib/doctor-theme";
import { NoteEditor } from "./note-editor";

export const metadata: Metadata = { title: "Note de consultation | CareLink" };

/** The id is only known when the page is asked for, inside <Suspense>. */
async function Editor({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;
  return <NoteEditor appointmentId={appointmentId} />;
}

export default function NotePage(
  props: PageProps<"/doctor/notes/[appointmentId]">,
) {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <Suspense
            fallback={
              <p role="status" className="mt-6">
                Chargement…
              </p>
            }
          >
            <Editor params={props.params} />
          </Suspense>
        </div>
      </main>
    </RequireAuth>
  );
}
