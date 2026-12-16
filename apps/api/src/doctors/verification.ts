import type { DoctorProfile } from '../generated/prisma/client.js';
import type { SaveDoctorProfile } from './doctors.schemas.js';

/**
 * Whether an admin must check the profile again after this change.
 *
 * The admin approved one licence number for one specialty, so changing either
 * cancels the approval. Saving a rejected profile sends it back for review.
 */
export function needsNewReview(
  current: Pick<
    DoctorProfile,
    'licenseNumber' | 'specialtyId' | 'verificationStatus'
  >,
  next: Pick<SaveDoctorProfile, 'licenseNumber' | 'specialtyId'>,
): boolean {
  return (
    current.verificationStatus === 'rejected' ||
    current.licenseNumber !== next.licenseNumber ||
    current.specialtyId !== next.specialtyId
  );
}
