/**
 * Patients screen text (architecture §2.11), from Stitch "Patients" and its
 * states. §11 changes: "Wound size trend" (not "Healing trend"), no MRN in
 * the no-match message, a live update is a Toast ("New check"), not a pill.
 */
export const patientsCopy = {
  title: 'Patients',
  count: (n: number) => (n === 1 ? '1 patient' : `${n} patients`),
  searchLabel: 'Search patients by name',
  searchPlaceholder: 'Search patients by name',
  tableCaption: 'Patients',
  columns: {
    name: 'Name',
    wounds: 'Wounds',
    area: 'Latest area',
    lastUpload: 'Last upload',
    trend: 'Wound size trend',
    note: 'Note',
    open: 'Open patient',
  },
  openRow: (name: string) => `Open ${name}`,
  unnamedPatient: 'Unnamed patient',
  itemLabel: 'patients',
  empty: {
    title: 'No patients yet',
    message: 'Patients appear here once they register with your clinic.',
  },
  noMatches: {
    title: (query: string) => `No patients match '${query}'`,
    message: 'Check the spelling, or try another part of the name.',
    clear: 'Clear search',
  },
  error: {
    title: "Couldn't load patient data",
    message: 'Check your connection and try again.',
    retry: 'Retry',
  },
  liveCheck: (name: string, site: string) => `New check from ${name} · ${site}`,
  view: 'View',
} as const;
