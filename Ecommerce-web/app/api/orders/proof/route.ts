import { NextResponse } from 'next/server';
import { publicCrmFetch } from '@/lib/saamparkCrmApi';

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const { status, json } = await publicCrmFetch('/checkout/submit-payment-proof', {
        method: 'POST',
        body: formData,
      });
      return NextResponse.json(json, { status: status || (json.success ? 200 : 400) });
    }

    const body = await req.json();
    const { status, json } = await publicCrmFetch('/checkout/submit-payment-proof', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return NextResponse.json(json, { status: status || (json.success ? 200 : 400) });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to submit payment proof.' },
      { status: 500 }
    );
  }
}
