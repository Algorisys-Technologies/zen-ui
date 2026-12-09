/**
 * Common email domains, for an app's own domain suggestions on an email
 * field. React's and Solid's input.constants.ts export the same list; no
 * binding's Input reads it — it is data for the caller, not behaviour.
 */
export const DEFAULT_EMAIL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "icloud.com",
] as const;
