import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex max-w-3xl flex-1 flex-col items-start justify-center gap-6 px-4 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">
        Find a verified doctor and book an appointment.
      </h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        CareLink connects patients in Tunisia with doctors, simply and securely.
      </p>
      <div className="flex gap-3">
        <Link
          href="/doctors"
          className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
        >
          Trouver un médecin
        </Link>
        <Link
          href="/register"
          className="rounded-lg border border-zinc-300 px-4 py-2 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Create an account
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-zinc-300 px-4 py-2 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Log in
        </Link>
      </div>
    </main>
  );
}
