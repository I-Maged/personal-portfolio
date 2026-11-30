import { timingSafeEqual } from "node:crypto";

export function isAdminEmail(
  userEmail: string | null | undefined,
  configuredEmail: string | undefined,
): boolean {
  const normalizedUserEmail = userEmail?.trim().toLowerCase();
  const normalizedConfiguredEmail = configuredEmail?.trim().toLowerCase();

  return Boolean(
    normalizedUserEmail &&
      normalizedConfiguredEmail &&
      normalizedUserEmail === normalizedConfiguredEmail,
  );
}

export function isMissingAuthSession(
  error: { name?: string } | null | undefined,
): boolean {
  return error?.name === "AuthSessionMissingError";
}

export function isAuthorizedCron(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  if (!authorization || !secret) {
    return false;
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(authorization);

  return (
    expected.length === provided.length &&
    timingSafeEqual(expected, provided)
  );
}
