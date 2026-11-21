/**
 * Query keys shared across features (architecture §2.9). A feature never
 * imports another feature (§2), so keys that more than one feature
 * invalidates live here: saving a note refreshes the patient roster.
 */
export const patientKeys = {
  all: ['patients'] as const,
  roster: () => [...patientKeys.all, 'roster'] as const,
};
