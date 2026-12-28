"use client";

import { useState, type FormEvent } from "react";
import { LoadProblem } from "@/components/load-problem";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  field,
  goodNotice,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { AdminUser, AdminUserPage, Role, UserStatus } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { explain } from "./messages";

const roleLabels: Record<Role, string> = {
  patient: "Patient",
  doctor: "Médecin",
  secretary: "Secrétaire",
  admin: "Admin",
  pharmacist: "Pharmacien",
  lab: "Laboratoire",
  clinic: "Clinique",
};

type Search = { q: string; role: string; page: number };
type Report = {
  setDone: (text: string) => void;
  setError: (text: string) => void;
};

export function UserManagement() {
  const [search, setSearch] = useState<Search>({ q: "", role: "", page: 1 });
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const query = new URLSearchParams({
    q: search.q,
    role: search.role,
    page: String(search.page),
  }).toString();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSearch({
      q: String(form.get("q") ?? "").trim(),
      role: String(form.get("role") ?? ""),
      page: 1,
    });
    setDone("");
    setError("");
  }

  return (
    <section aria-labelledby="users-title" className={card}>
      <h2 id="users-title" className={cardTitle}>
        Utilisateurs
      </h2>
      <form
        role="search"
        onSubmit={submit}
        className="mt-4 flex flex-wrap items-end gap-3"
      >
        <label className="grid min-w-0 flex-1 basis-56 gap-1">
          <span className="font-semibold">Nom ou email</span>
          <input
            name="q"
            type="search"
            maxLength={100}
            defaultValue={search.q}
            className={field}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Rôle</span>
          <select name="role" defaultValue={search.role} className={field}>
            <option value="">Tous</option>
            {Object.entries(roleLabels).map(([role, label]) => (
              <option key={role} value={role}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={primaryButton}>
          Rechercher
        </button>
      </form>

      {error && (
        <p role="alert" className={`mt-4 ${badNotice}`}>
          {error}
        </p>
      )}
      <p role="status" className={done ? `mt-4 ${goodNotice}` : undefined}>
        {done}
      </p>

      {/* A new list for each search and page, so the old one is never shown. */}
      <UserList
        key={query}
        query={query}
        page={search.page}
        goTo={(page) => setSearch({ ...search, page })}
        setDone={setDone}
        setError={setError}
      />
    </section>
  );
}

function UserList({
  query,
  page,
  goTo,
  setDone,
  setError,
}: Report & { query: string; page: number; goTo: (page: number) => void }) {
  const { user: me } = useAuth();
  const { data, setData, failed, reload } = useApi<AdminUserPage>(
    `/admin/users?${query}`,
  );
  const [busyId, setBusyId] = useState<string>();

  async function setStatus(user: AdminUser, status: UserStatus) {
    if (busyId) return;
    const name = `${user.firstName} ${user.lastName}`;
    if (
      status === "suspended" &&
      !window.confirm(
        `Suspendre le compte de ${name} ? Cette personne ne pourra plus se connecter.`,
      )
    ) {
      return;
    }
    setBusyId(user.id);
    setDone("");
    setError("");
    try {
      const saved = await api<AdminUser>(`/admin/users/${user.id}/status`, {
        method: "PATCH",
        body: { status },
      });
      if (data) {
        setData({
          ...data,
          items: data.items.map((row) => (row.id === saved.id ? saved : row)),
        });
      }
      setDone(
        status === "suspended"
          ? `Le compte de ${name} est suspendu.`
          : `Le compte de ${name} est réactivé.`,
      );
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusyId(undefined);
    }
  }

  if (failed) return <LoadProblem onRetry={reload} />;
  if (!data) return <p className="mt-4">Chargement…</p>;
  if (data.items.length === 0) {
    return <p className={`mt-4 ${muted}`}>Aucun utilisateur ne correspond.</p>;
  }

  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  return (
    <>
      <p className={`mt-4 ${muted}`}>
        {data.total} utilisateur{data.total > 1 ? "s" : ""}
      </p>
      <ul className="mt-2 divide-y divide-[#DCEBE8]">
        {data.items.map((user) => {
          const suspended = user.status === "suspended";
          const isMe = user.id === me?.id;
          const name = `${user.firstName} ${user.lastName}`;
          return (
            <li
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <p className="font-semibold">
                  {name}
                  {isMe && " (vous)"}
                </p>
                <p className={`break-words ${muted}`}>
                  {user.email} ·{" "}
                  {user.roles.map((role) => roleLabels[role]).join(", ")}
                  {suspended && (
                    <strong className="text-red-800"> · Suspendu</strong>
                  )}
                </p>
              </div>
              {!isMe &&
                (suspended ? (
                  <button
                    onClick={() => setStatus(user, "active")}
                    aria-disabled={busyId !== undefined}
                    aria-label={`Réactiver le compte de ${name}`}
                    className={secondaryButton}
                  >
                    Réactiver
                  </button>
                ) : (
                  <button
                    onClick={() => setStatus(user, "suspended")}
                    aria-disabled={busyId !== undefined}
                    aria-label={`Suspendre le compte de ${name}`}
                    className={dangerButton}
                  >
                    Suspendre
                  </button>
                ))}
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <nav
          aria-label="Pages"
          className="mt-4 flex flex-wrap items-center gap-3"
        >
          <button
            onClick={() => goTo(page - 1)}
            disabled={page <= 1}
            className={secondaryButton}
          >
            Précédent
          </button>
          <span>
            Page {page} sur {pages}
          </span>
          <button
            onClick={() => goTo(page + 1)}
            disabled={page >= pages}
            className={secondaryButton}
          >
            Suivant
          </button>
        </nav>
      )}
    </>
  );
}
