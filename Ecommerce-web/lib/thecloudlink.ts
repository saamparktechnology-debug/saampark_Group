import crypto from 'crypto';

const GATEWAY_BASE = 'https://upi.thecloudlink.in/api/v1';

function getGatewayCredentials() {
  const apiKey = process.env.THECLOUDLINK_API_KEY || '';
  const apiSecret = process.env.THECLOUDLINK_API_SECRET || '';
  const webhookSecret = process.env.THECLOUDLINK_WEBHOOK_SECRET || apiSecret;
  return { apiKey, apiSecret, webhookSecret };
}

export function sanitizeClientOrderId(orderNo: string): string {
  const cleaned = String(orderNo || '')
    .replace(/[^A-Za-z0-9_-]/g, '_')
    .slice(0, 64);
  return cleaned || `ORD_${Date.now()}`;
}

export async function createCloudlinkOrder(params: {
  amount: number;
  clientOrderId: string;
  redirectUrl?: string;
  customerName?: string;
  customerEmail?: string;
  customerMobile?: string;
  note?: string;
}) {
  const { apiKey, apiSecret } = getGatewayCredentials();
  if (!apiKey || !apiSecret) {
    return { ok: false as const, message: 'Payment gateway credentials not configured.' };
  }

  const boundedAmount = Math.min(100000, Math.max(1, Number(params.amount.toFixed(2))));

  const res = await fetch(`${GATEWAY_BASE}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Api-Key': apiKey,
      'X-Api-Secret': apiSecret,
    },
    body: JSON.stringify({
      amount: boundedAmount,
      client_order_id: sanitizeClientOrderId(params.clientOrderId),
      ...(params.redirectUrl ? { redirect_url: params.redirectUrl } : {}),
      ...(params.customerName ? { customer_name: params.customerName.slice(0, 100) } : {}),
      ...(params.customerEmail ? { customer_email: params.customerEmail.slice(0, 255) } : {}),
      ...(params.customerMobile ? { customer_mobile: params.customerMobile.slice(0, 20) } : {}),
      ...(params.note ? { note: params.note.slice(0, 50) } : {}),
    }),
    cache: 'no-store',
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.success || !json?.data) {
    return {
      ok: false as const,
      status: res.status,
      message: json?.message || `Gateway error (${res.status})`,
    };
  }

  return { ok: true as const, data: json.data };
}

export async function getCloudlinkOrderStatus(orderIdOrClientId: string) {
  const { apiKey, apiSecret } = getGatewayCredentials();
  if (!apiKey || !apiSecret) {
    return { ok: false as const, message: 'Payment gateway credentials not configured.' };
  }

  const res = await fetch(
    `${GATEWAY_BASE}/orders/${encodeURIComponent(orderIdOrClientId)}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Api-Key': apiKey,
        'X-Api-Secret': apiSecret,
      },
      cache: 'no-store',
    }
  );

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.success || !json?.data) {
    return {
      ok: false as const,
      status: res.status,
      message: json?.message || `Gateway status error (${res.status})`,
    };
  }

  return { ok: true as const, data: json.data };
}

export function verifyCloudlinkWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const { webhookSecret } = getGatewayCredentials();
  if (!webhookSecret || !signatureHeader) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((kv) => {
      const idx = kv.indexOf('=');
      return idx > -1 ? [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()] : [kv, ''];
    })
  );

  const t = parts.t;
  const v1 = parts.v1;
  if (!t || !v1) return false;

  const tsNum = Number(t);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > 300) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${t}.${rawBody}`)
    .digest('hex');

  const a = Buffer.from(v1, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
