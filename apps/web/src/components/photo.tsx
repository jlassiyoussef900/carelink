import { API_URL } from "@/lib/api";
import { avatar, initials } from "@/lib/doctor-theme";

type Person = { firstName: string; lastName: string; photoId: string | null };

/**
 * A photo, or the initials. Always next to the name, so screen readers skip it.
 * `path` is the API path; the photo's id in it makes a new photo show at once.
 */
export function Photo({
  person,
  path,
  className,
}: {
  person: Person;
  path: string;
  /** Size, corners and text size. */
  className: string;
}) {
  if (!person.photoId) {
    return (
      <div aria-hidden="true" className={`${avatar} ${className}`}>
        {initials(person.firstName, person.lastName)}
      </div>
    );
  }
  return (
    // Served by the API, already small: nothing for next/image to do.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${API_URL}${path}?v=${person.photoId}`}
      alt=""
      className={`shrink-0 object-cover ${className}`}
    />
  );
}
