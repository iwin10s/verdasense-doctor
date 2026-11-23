/**
 * Auth text (architecture §2.11), from Stitch "Clinician Sign-in",
 * "Clinician Password Reset" and "Password Reset - Link Sent". Neutral:
 * the pages never say whether an email belongs to a doctor (FR_DAU_03/04).
 */
export const authCopy = {
  signIn: {
    formLabel: 'Sign in',
    email: 'Email address',
    emailPlaceholder: 'Enter your clinic email',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    forgot: 'Forgot password?',
    submit: 'Sign in',
    incorrect: 'Incorrect email or password',
    emailRequired: 'Enter your email address.',
    emailInvalid: 'Enter a valid email address.',
    passwordRequired: 'Enter your password.',
    failed: "Couldn't sign in. Check your connection and try again.",
  },
  reset: {
    title: 'Reset password',
    description: "We'll email you a reset link.",
    hint: 'Please provide your verified hospital or institutional email.',
    submit: 'Send link',
    back: 'Back to sign in',
    failed: "Couldn't send the link. Check your connection and try again.",
  },
  /**
   * /update-password, the reset email's link. No Stitch screen: built from
   * "Clinician Password Reset" (owner, 23 Nov 2026). Wording proposed.
   */
  update: {
    title: 'Set a new password',
    description: 'Choose a new password for your account.',
    password: 'New password',
    passwordPlaceholder: 'Enter a new password',
    confirm: 'Confirm new password',
    confirmPlaceholder: 'Enter the new password again',
    hint: 'At least 8 characters.',
    required: 'Enter a new password.',
    tooShort: 'Use at least 8 characters.',
    mismatch: "The passwords don't match.",
    submit: 'Save password',
    failed: "Couldn't save the password. Check your connection and try again.",
    checking: 'Checking your reset link…',
    expiredTitle: 'This link has expired',
    expiredText: 'Reset links work once and expire after a while. Ask for a new one.',
    requestNew: 'Send a new link',
    doneTitle: 'Password updated',
    doneText: 'Your new password is saved.',
    continue: 'Continue',
    back: 'Back to sign in',
  },
  linkSent: {
    title: 'Check your email',
    sentTo: 'We sent a reset link to',
    follow: 'Please follow the instructions in the email to set a new password.',
    back: 'Back to sign in',
    notReceived: "Didn't receive an email?",
    resend: 'Resend link',
    resent: 'Link sent again.',
  },
} as const;
