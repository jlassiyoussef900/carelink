"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { consultationText, languageText } from "@/lib/doctor-labels";
import {
  badNotice,
  card,
  field,
  goodNotice,
  link,
  muted,
  primaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { City, OwnDoctorProfile, Specialty } from "@/lib/types";

type Data = {
  specialties: Specialty[];
  cities: City[];
  /** Null until the doctor saves a profile for the first time. */
  profile: OwnDoctorProfile | null;
};

async function loadData(): Promise<Data> {
  const [specialties, cities, profile] = await Promise.all([
    api<Specialty[]>("/specialties"),
    api<City[]>("/cities"),
    api<OwnDoctorProfile>("/doctors/me").catch((error) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
  ]);
  return { specialties, cities, profile };
}

/** Found before sending. */
const NO_TYPE = "Cochez au moins un type de consultation.";

function explain(error: unknown): string {
  if (error === NO_TYPE) return NO_TYPE;
  switch (error instanceof ApiError && error.status) {
    case 400:
      return "Certaines informations ne sont pas valides. Vérifiez les champs et réessayez.";
    case 401:
      return "Connectez-vous avec votre compte médecin pour voir cette page.";
    case 403:
      return "Cette page est réservée aux médecins.";
    case 409:
      return "Ce numéro d’inscription est déjà utilisé par un autre compte.";
    default:
      return "Le service ne répond pas. Réessayez dans un instant.";
  }
}

const statusText = {
  pending:
    "En attente de vérification. Les patients ne voient pas encore votre profil.",
  verified: "Profil vérifié et visible par les patients.",
  rejected:
    "Profil refusé. Corrigez vos informations, puis enregistrez pour demander une nouvelle vérification.",
};

const statusStyle = {
  pending: waitNotice,
  verified: goodNotice,
  rejected: badNotice,
};

export function ProfileEditor() {
  const [data, setData] = useState<Data>();
  const [loadError, setLoadError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    loadData().then(
      (loaded) => !ignore && setData(loaded),
      (error) => !ignore && setLoadError(error),
    );
    return () => {
      ignore = true;
    };
  }, [attempt]);

  if (loadError) {
    const canRetry = !(
      loadError instanceof ApiError && [401, 403].includes(loadError.status)
    );
    return (
      <div role="alert" className="mt-6">
        <p>{explain(loadError)}</p>
        {canRetry && (
          <button
            onClick={() => {
              setLoadError(undefined);
              setAttempt(attempt + 1);
            }}
            className={`${primaryButton} mt-4`}
          >
            Réessayer
          </button>
        )}
      </div>
    );
  }
  if (!data) {
    return (
      <p role="status" className="mt-6">
        Chargement de votre profil…
      </p>
    );
  }
  return <ProfileForm {...data} />;
}

function ProfileForm({ specialties, cities, profile: initial }: Data) {
  const { refresh } = useAuth();
  const [profile, setProfile] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<unknown>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const consultationTypes = form.getAll("consultationTypes");
    if (consultationTypes.length === 0) {
      setSaved(false);
      return setError(NO_TYPE);
    }
    setSaving(true);
    setSaved(false);
    setError(undefined);
    try {
      const result = await api<OwnDoctorProfile>("/doctors/me", {
        method: "PUT",
        body: {
          specialtyId: Number(form.get("specialtyId")),
          cityId: Number(form.get("cityId")),
          licenseNumber: form.get("licenseNumber"),
          bio: form.get("bio"),
          clinicAddress: form.get("clinicAddress"),
          languages: form.getAll("languages"),
          consultationTypes,
        },
      });
      setProfile(result);
      setSaved(true);
      // The first save changes the account: it has a doctor profile now.
      if (!profile) void refresh();
    } catch (caught) {
      setError(caught);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {profile ? (
        <p className={`mt-6 ${statusStyle[profile.verificationStatus]}`}>
          {statusText[profile.verificationStatus]}{" "}
          {profile.verificationStatus === "verified" && (
            <Link href={`/doctors/${profile.id}`} className={link}>
              Voir mon profil public
            </Link>
          )}
        </p>
      ) : (
        <p className={`mt-3 text-lg ${muted}`}>
          Remplissez votre profil. Un administrateur le vérifiera avant qu’il
          soit visible par les patients.
        </p>
      )}

      {profile && (
        <p className="mt-4">
          <Link href="/doctor/availability" className={link}>
            Modifier mes horaires
          </Link>
        </p>
      )}

      <form
        onSubmit={save}
        onChange={() => setSaved(false)}
        className={`${card} mt-6 space-y-6`}
      >
        <Field
          label="Numéro d’inscription à l’Ordre"
          name="licenseNumber"
          hint="Les patients ne le voient pas. Si vous le changez, votre profil devra être vérifié à nouveau."
        >
          <input
            id="licenseNumber"
            name="licenseNumber"
            required
            minLength={3}
            maxLength={50}
            defaultValue={profile?.licenseNumber}
            aria-describedby="licenseNumber-hint"
            className={inputStyle}
          />
        </Field>

        <Field
          label="Spécialité"
          name="specialtyId"
          hint="Si vous la changez, votre profil devra être vérifié à nouveau."
        >
          <select
            id="specialtyId"
            name="specialtyId"
            required
            defaultValue={profile?.specialty.id ?? ""}
            aria-describedby="specialtyId-hint"
            className={inputStyle}
          >
            <option value="" disabled>
              Choisissez une spécialité
            </option>
            {specialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Ville" name="cityId">
          <select
            id="cityId"
            name="cityId"
            required
            defaultValue={profile?.city.id ?? ""}
            className={inputStyle}
          >
            <option value="" disabled>
              Choisissez une ville
            </option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Adresse du cabinet (facultatif)" name="clinicAddress">
          <input
            id="clinicAddress"
            name="clinicAddress"
            maxLength={200}
            defaultValue={profile?.clinicAddress ?? ""}
            className={inputStyle}
          />
        </Field>

        <Checkboxes
          legend="Types de consultation"
          name="consultationTypes"
          choices={consultationText}
          checked={profile?.consultationTypes ?? ["clinic"]}
        />
        <Checkboxes
          legend="Langues parlées (facultatif)"
          name="languages"
          choices={languageText}
          checked={profile?.languages ?? []}
        />

        <Field label="Présentation (facultatif)" name="bio">
          <textarea
            id="bio"
            name="bio"
            rows={5}
            maxLength={1000}
            defaultValue={profile?.bio ?? ""}
            className={inputStyle}
          />
        </Field>

        {error !== undefined && (
          <p role="alert" className={badNotice}>
            {explain(error)}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button
            aria-disabled={saving}
            className={primaryButton}
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
          <p role="status">{saved && "Profil enregistré."}</p>
        </div>
      </form>
    </>
  );
}

function Checkboxes(props: {
  legend: string;
  name: string;
  choices: Record<string, string>;
  checked: string[];
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{props.legend}</legend>
      <div className="mt-1.5 flex flex-wrap gap-x-6">
        {Object.entries(props.choices).map(([value, text]) => (
          <label key={value} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              name={props.name}
              value={value}
              defaultChecked={props.checked.includes(value)}
              className="size-5 accent-[#0B5750]"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const inputStyle = `${field} mt-1.5 block w-full`;

function Field(props: {
  label: string;
  name: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={props.name} className="font-semibold">
        {props.label}
      </label>
      {props.children}
      {props.hint && (
        <p id={`${props.name}-hint`} className={`mt-1.5 text-sm ${muted}`}>
          {props.hint}
        </p>
      )}
    </div>
  );
}
