export function isInternalEmail(email?: string | null) {
  if (!email) {
    return false;
  }

  const domain = email.split("@")[1]?.toLowerCase();
  const internalDomains = (process.env.INTERNAL_EMAIL_DOMAINS ?? "example.com")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return domain ? internalDomains.includes(domain) : false;
}
