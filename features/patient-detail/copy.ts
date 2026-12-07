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
  progress: {
    summaryLabel: 'Progress summary',
    trendLabel: 'Wound size trend',
    areaLabel: 'Area',
    checksLabel: 'Checks tracked',
    chartTitle: (calibrated: boolean) => `Wound area (${calibrated ? 'cm²' : 'px²'})`,
    tissueTitle: 'Tissue composition',
    noTissue: 'No tissue results for this wound yet.',
    oneTissue: 'Tissue change appears after the next check with a tissue result.',
    timelineTitle: 'Tissue map timeline',
    tissueUnavailable: 'Tissue unavailable',
    tissueMapAlt: (date: string) => `Tissue map, ${date}`,
    area: (area: string) => `Area: ${area}`,
  },
  unsaved: {
    title: 'Discard unsaved note?',
    message: "Your note hasn't been saved. Discarding removes the text you wrote.",
    keep: 'Keep editing',
    discard: 'Discard',
  },
  notes: {
    noteTitle: 'Clinical note',
    onePerCheck: '1 note per check',
    check: (date: string) => `Check: ${date}`,
    checkPhoto: (dateTime: string) => `Check photo: ${dateTime}`,
    fieldLabel: 'Note for the patient',
    placeholder: 'Write advice for the patient…',
    signedBy: (name: string) => `Signed by ${name}`,
    attachInfo: (date: string) =>
      `Only 1 note can be saved per check. Saving attaches this note to the ${date} check.`,
    willSee: 'The patient will see this note in their app.',
    canSee: 'The patient can see this note in their app.',
    /** Plan §4.4: "Edited by Dr. <editor>, <date>"; the name hides when missing. */
    editedBy: (name: string | null, at: string) =>
      name ? `Edited by ${name}, ${at}` : `Edited ${at}`,
    savedAt: (at: string) => `Saved ${at}`,
    edit: 'Edit',
    editNote: 'Edit note',
    cancel: 'Cancel',
    save: 'Save note',
    required: 'Write the note before saving.',
    tooLong: (max: number) => `Keep the note under ${max} characters.`,
    draftRestored: 'Unsaved draft restored.',
    saveFailed: "Couldn't save the note. Your text is still here; try again.",
    saved: (name: string) => `Note saved. ${name} can now see it.`,
    previousTitle: 'Previous notes',
    noPrevious: 'No other notes on this wound yet.',
    /** Plan §3 decision 45: the selected check's T.I.M.E. assessment. */
    assessed: (date: string) => `Assessed ${date}`,
    confirmed: (corrected: number) =>
      corrected === 0
        ? 'Patient-confirmed'
        : `Patient-confirmed · ${corrected} ${corrected === 1 ? 'value' : 'values'} corrected`,
  },
  liveCheck: (name: string, site: string) => `New check from ${name} · ${site}`,
  /** Proposed wording (not yet a plan §3 decision): another doctor's note. */
  liveNote: (name: string) => `Note updated: ${name}`,
  view: 'View',
} as const;
