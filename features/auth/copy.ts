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
