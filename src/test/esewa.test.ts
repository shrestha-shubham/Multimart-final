import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assertEsewaCompletion,
  checkEsewaStatus,
  createEsewaForm,
  getEsewaConfig,
} from "@/lib/esewa.server";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("eSewa ePay v2", () => {
  it("selects sandbox and production endpoints only from server configuration", () => {
    vi.stubEnv("ESEWA_MERCHANT_CODE", "EPAYTEST");
    vi.stubEnv("ESEWA_SECRET_KEY", "sandbox-secret");
    vi.stubEnv("ESEWA_ENVIRONMENT", "sandbox");
    expect(getEsewaConfig()).toMatchObject({
      formUrl: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
      statusUrl: "https://rc.esewa.com.np/api/epay/transaction/status/",
    });

    vi.stubEnv("ESEWA_ENVIRONMENT", "production");
    expect(getEsewaConfig()).toMatchObject({
      formUrl: "https://epay.esewa.com.np/api/epay/main/v2/form",
      statusUrl: "https://epay.esewa.com.np/api/epay/transaction/status/",
    });
  });

  it("requires credentials and rejects unknown environments", () => {
    vi.stubEnv("ESEWA_MERCHANT_CODE", "");
    vi.stubEnv("ESEWA_SECRET_KEY", "");
    expect(() => getEsewaConfig()).toThrow(/ESEWA_MERCHANT_CODE/);

    vi.stubEnv("ESEWA_MERCHANT_CODE", "EPAYTEST");
    vi.stubEnv("ESEWA_SECRET_KEY", "secret");
    vi.stubEnv("ESEWA_ENVIRONMENT", "live");
    expect(() => getEsewaConfig()).toThrow(/sandbox or production/);
  });

  it("signs the documented fields and includes the original order amount", async () => {
    const config = {
      merchantCode: "EPAYTEST",
      secretKey: "sandbox-secret",
      formUrl: "https://example.test/form",
      statusUrl: "https://example.test/status",
    };
    const form = await createEsewaForm(config, {
      amount: 1234,
      transactionUuid: "order-uuid",
      successUrl: "https://multimart.test/success",
      failureUrl: "https://multimart.test/failure",
    });
    const message = "total_amount=1234,transaction_uuid=order-uuid,product_code=EPAYTEST";
    expect(form.fields).toMatchObject({
      amount: "1234",
      total_amount: "1234",
      transaction_uuid: "order-uuid",
      product_code: "EPAYTEST",
      signed_field_names: "total_amount,transaction_uuid,product_code",
    });
    expect(form.fields["signature"]).toBe(
      createHmac("sha256", "sandbox-secret").update(message).digest("base64"),
    );
  });

  it("does not accept an incomplete, mismatched, or different-amount success response", () => {
    const expected = { amount: 1500, transactionUuid: "saved-uuid", merchantCode: "EPAYTEST" };
    expect(
      assertEsewaCompletion(
        {
          status: "COMPLETE",
          total_amount: "1500.00",
          transaction_uuid: "saved-uuid",
          product_code: "EPAYTEST",
          ref_id: "ref-1",
        },
        expected,
      ),
    ).toBe("ref-1");
    expect(assertEsewaCompletion({ status: "PENDING" }, expected)).toBeNull();
    expect(() =>
      assertEsewaCompletion(
        {
          status: "COMPLETE",
          total_amount: "1500",
          transaction_uuid: "other-uuid",
          product_code: "EPAYTEST",
        },
        expected,
      ),
    ).toThrow(/did not match/);
    expect(() =>
      assertEsewaCompletion(
        {
          status: "COMPLETE",
          total_amount: "1499",
          transaction_uuid: "saved-uuid",
          product_code: "EPAYTEST",
        },
        expected,
      ),
    ).toThrow(/did not match/);
  });

  it("checks the status endpoint with the saved UUID and amount and surfaces API failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ status: "PENDING" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const config = {
      merchantCode: "EPAYTEST",
      secretKey: "secret",
      formUrl: "https://example.test/form",
      statusUrl: "https://example.test/status/",
    };
    await checkEsewaStatus(config, { amount: 1250, transactionUuid: "saved-uuid" });
    const requested = new URL(fetchMock.mock.calls[0]?.[0] as URL);
    expect(requested.searchParams.get("product_code")).toBe("EPAYTEST");
    expect(requested.searchParams.get("total_amount")).toBe("1250");
    expect(requested.searchParams.get("transaction_uuid")).toBe("saved-uuid");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 })));
    await expect(
      checkEsewaStatus(config, { amount: 1250, transactionUuid: "saved-uuid" }),
    ).rejects.toThrow(/HTTP 503/);
  });
});
