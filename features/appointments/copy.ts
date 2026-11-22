/**
 * Appointments text (architecture §2.11), from Stitch "Appointments",
 * "Appointments - Past", "- Empty State" and "- Error State". §10/§11: no
 * search, filter, booking, Reschedule/Cancel, "Booked", "Completed", synced
 * indicator or "Clinical Context & Notes".
 */
export const appointmentsCopy = {
  title: 'Appointments',
  viewsLabel: 'Appointment view',
  views: { upcoming: 'Upcoming', past: 'Past' },
  columns: {
    patient: 'Patient',
    date: 'Date',
    time: 'Time',
    type: 'Type',
    status: 'Status',
    details: 'Details',
  },
  types: { in_clinic: 'In person', video: 'Video call', calendar: 'Calendar event' },
  status: {
    confirmed: 'Confirmed',
    cancelled: 'Cancelled',
    unknown: 'Status unknown',
    calendar: 'Added in Google Calendar',
    notInCalendar: 'Not found in Google Calendar',
  },
  rowLabel: (name: string) => `Open appointment details for ${name}`,
  showing: (n: number, view: 'upcoming' | 'past') =>
    `Showing ${n} ${view} ${n === 1 ? 'appointment' : 'appointments'}`,
  syncError: 'Google Calendar sync error',
  syncErrorDetail:
    "Couldn't reach Google Calendar. Appointments from the clinic's records are shown; events added only in the calendar may be missing.",
  retry: 'Retry',
  empty: {
    upcoming: {
      title: 'No upcoming appointments',
      message:
        'When patients schedule clinical reviews or video calls, they will appear here organized by date.',
    },
    past: { title: 'No past appointments', message: 'Appointments appear here after their date.' },
  },
  error: {
    title: "Couldn't load appointments",
    message: 'Check your connection and try again.',
    retry: 'Try again',
  },
  panel: {
    title: 'Appointment details',
    profile: 'Profile',
    schedule: 'Schedule & status',
    when: 'Date & time',
    type: 'Type',
    status: 'Status',
    notInCalendar: "This appointment's Google Calendar event is missing or cancelled.",
    calendarOnly: 'Added directly in the clinic’s Google Calendar; not booked in the app.',
  },
  meet: {
    title: 'Video call link',
    provider: 'Google Meet',
    join: 'Join video call',
    copy: 'Copy link',
    copied: 'Link copied.',
  },
  /** Live Toasts (plan §3 decision 40). */
  live: {
    inserted: (name: string, when: string) => `New appointment: ${name} · ${when}`,
    cancelled: (name: string, when: string) => `Appointment cancelled: ${name} · ${when}`,
    updated: (name: string, when: string) => `Appointment updated: ${name} · ${when}`,
  },
  view: 'View',
} as const;
