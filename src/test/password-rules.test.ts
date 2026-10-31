import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { validateNewPassword } from "@/lib/account-auth";

describe("new password rules", () => {
  it("rejects fewer than 8 characters", () => expect(validateNewPassword("old12345", "abc123", "abc123")).not.toBeNull());
  it("requires a letter and a number", () => expect(validateNewPassword("old12345", "abcdefgh", "abcdefgh")).not.toBeNull());
  it("must differ from current", () => expect(validateNewPassword("same1234", "same1234", "same1234")).not.toBeNull());
  it("confirmation must match", () => expect(validateNewPassword("old12345", "newpass12", "newpass13")).not.toBeNull());
  it("accepts a valid password", () => expect(validateNewPassword("old12345", "newpass12", "newpass12")).toBeNull());
});
