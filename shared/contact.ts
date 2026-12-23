// Contact form limits, used by the form (web) and the request schema (api) so they always agree.

export const CONTACT_LIMITS = {
  name: { min: 1, max: 100 },
  email: { min: 3, max: 254 },
  message: { min: 10, max: 5000 },
} as const
