import { describe, expect, it } from "vitest";
import {
  isAdminEmail,
  isAuthorizedCron,
  isMissingAuthSession,
} from "@/lib/security";

describe("isAdminEmail", () => {
  it("matches the configured admin email without case sensitivity", () => {
    expect(isAdminEmail("Maged@example.com", "maged@example.com")).toBe(true);
  });

  it("does not grant access when the allowlist is missing or different", () => {
    expect(isAdminEmail("maged@example.com", undefined)).toBe(false);
    expect(isAdminEmail("other@example.com", "maged@example.com")).toBe(false);
  });
});

describe("isAuthorizedCron", () => {
  it("requires an exact bearer token and a configured secret", () => {
    expect(
      isAuthorizedCron("Bearer scheduled-secret", "scheduled-secret"),
    ).toBe(true);
    expect(isAuthorizedCron("Bearer wrong", "scheduled-secret")).toBe(false);
    expect(isAuthorizedCron("Bearer scheduled-secret", undefined)).toBe(false);
    expect(isAuthorizedCron(null, "scheduled-secret")).toBe(false);
  });
});

describe("isMissingAuthSession", () => {
  it("recognizes only Supabase's expected unauthenticated-session error", () => {
    expect(isMissingAuthSession({ name: "AuthSessionMissingError" })).toBe(
      true,
    );
    expect(isMissingAuthSession({ name: "AuthApiError" })).toBe(false);
    expect(isMissingAuthSession(null)).toBe(false);
  });
});
