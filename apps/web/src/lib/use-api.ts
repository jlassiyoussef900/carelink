"use client";

import { useEffect, useState } from "react";
import { api } from "./api";

/** Loads `path` once. `reload` tries again, `setData` shows a change at once. */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    api<T>(path).then(
      (loaded) => !ignore && setData(loaded),
      (caught) => !ignore && setError(caught),
    );
    return () => {
      ignore = true;
    };
  }, [path, attempt]);

  function reload() {
    setError(undefined);
    setAttempt(attempt + 1);
  }
  return { data, setData, error, failed: error !== undefined, reload };
}
