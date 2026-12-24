import { NextResponse } from 'next/server';
import { verifyCloudlinkWebhookSignature } from '@/lib/thecloudlink';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-signature');
    const event = req.headers.get('x-event') || '';
    const eventId = req.headers.get('x-event-id') || '';

    if (!verifyCloudlinkWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { success: false, message: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody || '{}');
    console.log('[thecloudlink-webhook]', {
      event: event || payload?.event,
      eventId,
      orderId: payload?.data?.order_id,
      clientOrderId: payload?.data?.client_order_id,
      status: payload?.data?.status,
      utr: payload?.data?.utr,
    });

    return NextResponse.json({ success: true, received: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Webhook processing error' },
      { status: 500 }
    );
  }
}
