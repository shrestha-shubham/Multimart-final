export type EsewaConfig = {
  merchantCode: string;
  secretKey: string;
  formUrl: string;
  statusUrl: string;
};

export type EsewaFormInput = {
  amount: number;
  transactionUuid: string;
  successUrl: string;
  failureUrl: string;
};

export type EsewaForm = {
  url: string;
  fields: Record<string, string>;
};

export function getEsewaConfig(): EsewaConfig {
  const environment = process.env["ESEWA_ENVIRONMENT"] || "sandbox";
  if (environment !== "sandbox" && environment !== "production") {
    throw new Error("ESEWA_ENVIRONMENT must be sandbox or production.");
  }

  const merchantCode = process.env["ESEWA_MERCHANT_CODE"]?.trim();
  const secretKey = process.env["ESEWA_SECRET_KEY"];
  if (!merchantCode || !secretKey) {
    throw new Error("Set ESEWA_MERCHANT_CODE and ESEWA_SECRET_KEY to enable eSewa payments.");
  }

  const production = environment === "production";
  return {
    merchantCode,
    secretKey,
    formUrl: production
      ? "https://epay.esewa.com.np/api/epay/main/v2/form"
      : "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    statusUrl: production
      ? "https://epay.esewa.com.np/api/epay/transaction/status/"
      : "https://rc.esewa.com.np/api/epay/transaction/status/",
  };
}

export async function createEsewaForm(
  config: EsewaConfig,
  input: EsewaFormInput,
): Promise<EsewaForm> {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new Error("eSewa payment amount must be a positive whole number.");
  }
  if (!input.transactionUuid) throw new Error("An eSewa transaction UUID is required.");

  const signedFieldNames = "total_amount,transaction_uuid,product_code";
  const fields: Record<string, string> = {
    amount: String(input.amount),
    tax_amount: "0",
    total_amount: String(input.amount),
    transaction_uuid: input.transactionUuid,
    product_code: config.merchantCode,
    product_service_charge: "0",
    product_delivery_charge: "0",
    success_url: input.successUrl,
    failure_url: input.failureUrl,
    signed_field_names: signedFieldNames,
  };
  const message = signedFieldNames
    .split(",")
    .map((field) => `${field}=${fields[field]}`)
    .join(",");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(config.secretKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)),
  );
  fields["signature"] = btoa(String.fromCharCode(...signature));
  return { url: config.formUrl, fields };
}

export type EsewaStatusResponse = {
  status?: unknown;
  total_amount?: unknown;
  transaction_uuid?: unknown;
  product_code?: unknown;
  ref_id?: unknown;
  transaction_code?: unknown;
};

export function assertEsewaCompletion(
  response: EsewaStatusResponse,
  expected: { amount: number; transactionUuid: string; merchantCode: string },
): string | null {
  if (response.status !== "COMPLETE") return null;
  if (
    response.transaction_uuid !== expected.transactionUuid ||
    response.product_code !== expected.merchantCode ||
    (typeof response.total_amount !== "string" && typeof response.total_amount !== "number") ||
    !Number.isFinite(Number(response.total_amount)) ||
    Number(response.total_amount) !== expected.amount
  ) {
    throw new Error("eSewa verification response did not match the order amount and transaction.");
  }
  const reference = response.ref_id ?? response.transaction_code;
  return typeof reference === "string" && reference.length > 0 ? reference : null;
}

export async function checkEsewaStatus(
  config: EsewaConfig,
  expected: { amount: number; transactionUuid: string },
): Promise<EsewaStatusResponse> {
  const url = new URL(config.statusUrl);
  url.searchParams.set("product_code", config.merchantCode);
  url.searchParams.set("total_amount", String(expected.amount));
  url.searchParams.set("transaction_uuid", expected.transactionUuid);

  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`eSewa status check failed with HTTP ${response.status}.`);
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("eSewa returned an invalid status response.");
  }
  return body as EsewaStatusResponse;
}
