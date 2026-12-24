import { NextResponse } from 'next/server';
import { publicCrmFetch, SAAMPARK_CLIENT_PORTAL_URL } from '@/lib/saamparkCrmApi';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ orderNumber: string[] }> }
) {
  try {
    const { orderNumber: segments } = await params;
    const orderNumber = Array.isArray(segments) ? segments.join('/') : String(segments || '');
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token') || '';

    if (!orderNumber) {
      return NextResponse.json(
        { success: false, message: 'Order number is required.' },
        { status: 400 }
      );
    }

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Order access token is required for tracking. Please use the order link from your browser or sign in to the Client Portal.',
        },
        { status: 400 }
      );
    }

    const { status, json } = await publicCrmFetch<any>(
      `/checkout/orders/${encodeURIComponent(orderNumber.trim())}?token=${encodeURIComponent(token.trim())}`
    );

    if (!json.success || !json.data) {
      return NextResponse.json(
        { success: false, message: json.message || 'Order not found in CRM.' },
        { status: status || 404 }
      );
    }

    const d = json.data;
    const pipeline = [
      { label: 'Order Created', done: true },
      {
        label: 'Payment Submitted / Verified',
        done: ['PAYMENT_SUBMITTED', 'PAID_PENDING_FULFILLMENT', 'CONFIRMED_FULFILLED'].includes(d.status),
      },
      {
        label: 'Confirmed & Provisioned',
        done: d.status === 'CONFIRMED_FULFILLED',
      },
    ];

    return NextResponse.json(
      {
        success: true,
        data: {
          order: {
            orderNumber: d.orderNo,
            status: d.status,
            totalAmount: Number(d.summary?.grandTotal || 0),
            createdAt: d.createdAt,
            items: d.items || [],
            invoice: d.invoice || null,
            receipt: d.receipt || null,
            provisioned: d.provisioned || null,
            clientPortalUrl: SAAMPARK_CLIENT_PORTAL_URL,
          },
          pipeline,
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('Order Query Error:', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to fetch order details.' },
      { status: 500 }
    );
  }
}
