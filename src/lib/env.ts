type RequiredKey = "DATABASE_URL" | "AUTH_SECRET";

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

function getEnv(name: string): string | undefined {
  const value = process.env[name];
  if (!value) {
    return undefined;
  }

  const normalized = value.trim();
  if (!normalized || normalized === "REPLACE_ME") {
    return undefined;
  }

  return normalized;
}

function requireEnv(name: RequiredKey): string {
  const value = getEnv(name);
  if (!value) {
    if (isBuildPhase) {
      return `BUILD_TIME_PLACEHOLDER_${name}`;
    }

    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  databaseUrl: requireEnv("DATABASE_URL"),
  authSecret: requireEnv("AUTH_SECRET"),
  appUrl: getEnv("APP_URL") ?? "http://localhost:3000",
  appTimezone: getEnv("APP_TIMEZONE") ?? "America/Chicago",
  nodeEnv: getEnv("NODE_ENV") ?? "development",
  allowDevAuth: getEnv("ALLOW_DEV_AUTH") === "true",
  internalEmailDomains: (getEnv("INTERNAL_EMAIL_DOMAINS") ?? "example.com")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean),
  duoSyncMode: getEnv("DUO_SYNC_MODE") ?? "mock",
  duoParentIkey: getEnv("DUO_PARENT_IKEY"),
  duoParentSkey: getEnv("DUO_PARENT_SKEY"),
  duoParentApiHost: getEnv("DUO_PARENT_API_HOST"),
  duoParentAccountName: getEnv("DUO_PARENT_ACCOUNT_NAME") ?? "Version2llc",
  duoAdminIkey: getEnv("DUO_ADMIN_IKEY"),
  duoAdminSkey: getEnv("DUO_ADMIN_SKEY"),
  duoAdminApiHost: getEnv("DUO_ADMIN_API_HOST"),
  entraClientId: getEnv("AUTH_MICROSOFT_ENTRA_ID_ID"),
  entraClientSecret: getEnv("AUTH_MICROSOFT_ENTRA_ID_SECRET"),
  entraIssuer: getEnv("AUTH_MICROSOFT_ENTRA_ID_ISSUER"),
};
