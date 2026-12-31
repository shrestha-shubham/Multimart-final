import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  readOrder: vi.fn(),
  adminFrom: vi.fn(),
  update: vi.fn(),
  updateResult: { data: [{ id: "12345678-1234-1234-1234-123456789abc" }], error: null as unknown },
  updateError: null as unknown,
  notify: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validator: (data: unknown) => unknown = (data) => data;
    const builder = {
      middleware: () => builder,
      inputValidator: (fn: typeof validator) => {
        validator = fn;
        return builder;
      },
      handler: (fn: (args: unknown) => unknown) => (input: { data: unknown }) =>
        fn({
          data: validator(input.data),
          context: {
            userId: "buyer",
            supabase: {
              from: () => ({ select: () => ({ eq: () => ({ single: mocks.readOrder }) }) }),
            },
          },
        }),
    };
    return builder;
  },
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://multimart.test/orders"),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: mocks.adminFrom },
}));
vi.mock("@/lib/notify.server", () => ({ notifyStoreOwners: mocks.notify }));

import { verifyPayment } from "@/lib/orders.functions";

const orderId = "12345678-1234-1234-1234-123456789abc";
const transactionUuid = "fdf984c0-d2ee-45ac-bf10-8e270ceeecef";
const order = {
  id: orderId,
  order_number: "MM-ORDER",
  payment_method: "esewa",
  payment_status: "pending",
  payment_ref: null,
  payment_uuid: transactionUuid,
  total: 900,
};

function statusResponse(overrides: Record<string, unknown> = {}) {
  return new Response(
    JSON.stringify({
      status: "COMPLETE",
      total_amount: "900",
      transaction_uuid: transactionUuid,
      product_code: "EPAYTEST",
      ref_id: "esewa-ref",
      ...overrides,
    }),
    { status: 200 },
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("ESEWA_ENVIRONMENT", "sandbox");
  vi.stubEnv("ESEWA_MERCHANT_CODE", "EPAYTEST");
  vi.stubEnv("ESEWA_SECRET_KEY", "test-secret");
  mocks.readOrder.mockResolvedValue({ data: order, error: null });
  mocks.updateResult = { data: [{ id: orderId }], error: null };
  mocks.updateError = null;
  mocks.adminFrom.mockImplementation(() => ({
    update: (value: unknown) => {
      mocks.update(value);
      const query = {
        eq: () => query,
        in: () => query,
        select: async () => mocks.updateResult,
        then: (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) =>
          Promise.resolve({ error: mocks.updateError }).then(resolve, reject),
      };
      return query;
    },
  }));
});

describe("server-side eSewa order verification", () => {
  it("marks an order paid only after the matching status API response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(statusResponse()));
    const result = await verifyPayment({ data: { orderId } });
    expect(result).toEqual({ status: "paid" });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        payment_status: "paid",
        payment_ref: "esewa-ref",
        payment_verified_at: expect.any(String),
      }),
    );
    expect(mocks.notify).toHaveBeenCalledOnce();
  });

  it("accepts a late verified completion after a cancelled attempt", async () => {
    mocks.readOrder.mockResolvedValue({
      data: { ...order, payment_status: "failed" },
      error: null,
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(statusResponse()));
    await expect(verifyPayment({ data: { orderId } })).resolves.toEqual({ status: "paid" });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ payment_status: "paid" }));
  });

  it("rejects unauthorized orders without calling eSewa", async () => {
    mocks.readOrder.mockResolvedValue({ data: null, error: new Error("RLS denied") });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(verifyPayment({ data: { orderId } })).rejects.toThrow(/don't have access/);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.adminFrom).not.toHaveBeenCalled();
  });

  it("does not settle an amount or UUID mismatch", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(statusResponse({ total_amount: "899" })));
    await expect(verifyPayment({ data: { orderId } })).rejects.toThrow(/did not match/);
    expect(mocks.adminFrom).not.toHaveBeenCalled();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(statusResponse({ transaction_uuid: "unrelated" })),
    );
    await expect(verifyPayment({ data: { orderId } })).rejects.toThrow(/did not match/);
    expect(mocks.adminFrom).not.toHaveBeenCalled();
  });

  it("does not notify twice when duplicate callbacks race to update an order", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(statusResponse()));
    mocks.updateResult = { data: [], error: null };
    mocks.readOrder
      .mockResolvedValueOnce({ data: order, error: null })
      .mockResolvedValueOnce({ data: { payment_status: "paid" }, error: null });
    await expect(verifyPayment({ data: { orderId } })).resolves.toEqual({ status: "paid" });
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("leaves a pending payment unsettled when eSewa reports failure or the API is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(statusResponse({ status: "NOT_FOUND" })));
    await expect(verifyPayment({ data: { orderId } })).resolves.toEqual({ status: "failed" });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ payment_status: "failed" }),
    );

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 })));
    await expect(verifyPayment({ data: { orderId } })).rejects.toThrow(/HTTP 503/);
  });
});
