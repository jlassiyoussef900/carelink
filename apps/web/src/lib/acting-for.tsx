"use client";

import { createContext, useCallback, useContext } from "react";
import { api } from "./api";
import type { FamilyLink } from "./types";

/** The person this part of the page is about. Undefined: the user. */
export const PersonContext = createContext<FamilyLink | undefined>(undefined);
export const usePerson = () => useContext(PersonContext);

/** `api()` for the person of this page. */
export function usePatientApi() {
  const patientId = usePerson()?.patientId;
  return useCallback(
    <T,>(path: string, options: { method?: string; body?: unknown } = {}) =>
      api<T>(path, { ...options, patientId }),
    [patientId],
  );
}

/** Keeps the person in a link to another page of the same patient. */
export function usePersonHref() {
  const patientId = usePerson()?.patientId;
  return (path: string) => (patientId ? `${path}?pour=${patientId}` : path);
}
