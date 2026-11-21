/**
 * Patient detail text (architecture §2.11), from the Stitch "Patient Detail"
 * screens. §11 changes: tab "Checks" (not "Records"), "check" not "record".
 */
export const detailCopy = {
  breadcrumbRoot: 'Patients',
  unnamedPatient: 'Unnamed patient',
  profileButton: 'Patient profile',
  tabsLabel: 'Patient sections',
  tabs: { checks: 'Checks', progress: 'Progress', notes: 'Notes' },
  sitesLabel: 'Wound',
  checksTitle: 'Checks',
  newestFirst: 'Newest first',
  woundArea: 'Wound area',
  tissueTitle: 'Tissue Classification',
  aiTag: 'AI-generated',
  noTissue: 'Tissue breakdown unavailable for this check.',
  checkPhoto: (date: string) => `Check photo, ${date}`,
  profile: {
    title: 'Patient profile',
    fullName: 'Full name',
    email: 'Email',
    phone: 'Phone',
    dateOfBirth: 'Date of birth',
    clinicName: 'Clinic name',
    clinicAddress: 'Clinic address',
    wounds: 'Number of wounds',
    joined: 'Date joined',
  },
  noChecks: {
    title: 'No checks yet',
    message: "Checks appear here after the patient's first upload.",
  },
  notFound: {
    title: 'Patient not found',
    message: 'This patient may have been removed.',
    back: 'Back to patients',
  },
  error: {
    title: "Couldn't load this patient",
    message: 'Check your connection and try again.',
    retry: 'Retry',
  },
  comingNext: 'This tab arrives in the next build step.',
  liveCheck: (name: string, site: string) => `New check from ${name} · ${site}`,
  view: 'View',
} as const;
