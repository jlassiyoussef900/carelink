import { needsNewReview } from './verification.js';

describe('needsNewReview', () => {
  const verified = {
    licenseNumber: 'TN-100',
    specialtyId: 1,
    verificationStatus: 'verified',
  } as const;
  const same = { licenseNumber: 'TN-100', specialtyId: 1 };

  it('keeps the approval when licence and specialty stay the same', () => {
    expect(needsNewReview(verified, same)).toBe(false);
  });

  it.each([
    ['licence number', { ...same, licenseNumber: 'TN-200' }],
    ['specialty', { ...same, specialtyId: 2 }],
  ])('asks for a new review when the %s changes', (_, next) => {
    expect(needsNewReview(verified, next)).toBe(true);
  });

  it('sends a rejected profile back for review, even unchanged', () => {
    const rejected = { ...verified, verificationStatus: 'rejected' } as const;
    expect(needsNewReview(rejected, same)).toBe(true);
  });
});
