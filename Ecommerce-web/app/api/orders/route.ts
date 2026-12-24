import { NextResponse } from 'next/server';
import {
  publicCrmFetch,
  resolveCrmAssetUrl,
  SAAMPARK_CLIENT_PORTAL_URL,
} from '@/lib/saamparkCrmApi';
import { createCloudlinkOrder } from '@/lib/thecloudlink';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get('email');
  if (!email) {
    return NextResponse.json(
      { success: false, message: 'Email query parameter is required.' },
      { status: 400 }
    );
  }
  // New CRM uses token-protected per-order tracking (/checkout/orders/:orderNo?token=...)
  // and Client 360° Portal at crm.saamparktechnology.com/client-login
  return NextResponse.json({ success: true, data: [] }, { status: 200 });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.clientName || !body.email || !body.phone) {
      return NextResponse.json(
        { success: false, message: 'Client name, email, and phone number are required.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { success: false, message: 'At least one service package is required to place an order.' },
        { status: 400 }
      );
    }

    const mappedItems = body.items.map((item: any) => ({
      serviceId: String(item.crmServiceId || item.slug || item.serviceId || item.id),
      ...(item.planId ? { planId: String(item.planId) } : {}),
      quantity: Math.max(1, Math.min(36, Number(item.quantity) || 1)),
    }));

    const crmPayload = {
      items: mappedItems,
      billingType: body.gstNumber ? 'GST' : body.billingType || 'GST',
      paymentOption: body.paymentOption === 'SPLIT_50_50' ? 'SPLIT_50_50' : 'FULL',
      customer: {
        fullName: String(body.clientName).trim(),
        companyName: String(body.businessName || body.clientName).trim(),
        email: String(body.email).trim().toLowerCase(),
        phone: String(body.phone).trim(),
        whatsappPhone: String(body.phone).trim(),
        ...(body.gstNumber ? { gstin: String(body.gstNumber).trim().toUpperCase() } : {}),
        ...(body.address ? { billingAddress: String(body.address).trim() } : {}),
        ...(body.city ? { city: String(body.city).trim() } : {}),
        ...(body.state ? { state: String(body.state).trim() } : {}),
        ...(body.pincode ? { pincode: String(body.pincode).trim() } : {}),
      },
      notes: [body.notes, body.urgency ? `Urgency: ${body.urgency}` : '']
        .filter(Boolean)
        .join(' | '),
    };

    const { status, json } = await publicCrmFetch<any>('/checkout/orders', {
      method: 'POST',
      body: JSON.stringify(crmPayload),
    });

    if (!json.success || !json.data) {
      return NextResponse.json(
        {
          success: false,
          code: json.code,
          message: json.message || 'Failed to create order in CRM.',
          details: json.details,
        },
        { status: status || 400 }
      );
    }

    const d = json.data;
    const summary = d.summary || {};
    const payableAmount = Number(summary.payableNowAmount || summary.grandTotal || body.totalAmount || 1);

    const gwRes = await createCloudlinkOrder({
      amount: payableAmount,
      clientOrderId: d.orderNo,
      redirectUrl: `https://www.saampark.com/track?order=${encodeURIComponent(d.orderNo)}&token=${encodeURIComponent(d.accessToken)}`,
      customerName: String(body.clientName).trim(),
      customerEmail: String(body.email).trim().toLowerCase(),
      customerMobile: String(body.phone).trim(),
      note: `Saampark ${d.orderNo}`,
    });

    return NextResponse.json(
      {
        success: true,
        message: json.message || 'Order created successfully',
        data: {
          order: {
            id: d.orderId,
            orderNumber: d.orderNo,
            accessToken: d.accessToken,
            status: d.status,
            gateway: gwRes.ok ? 'THECLOUDLINK_UPI' : d.gateway,
            expiresAt: d.expiresAt,
            subtotal: Number(summary.subtotal || body.subtotal || 0),
            discountAmount: Number(summary.discountAmount || body.discountAmount || 0),
            gstAmount:
              Number(summary.cgstAmount || 0) +
              Number(summary.sgstAmount || 0) +
              Number(summary.igstAmount || 0),
            totalAmount: Number(summary.grandTotal || body.totalAmount || 0),
            payableNowAmount: payableAmount,
            razorpay: d.razorpay || null,
            paymentGateway: gwRes.ok
              ? {
                  provider: 'thecloudlink',
                  gatewayOrderId: gwRes.data.order_id,
                  clientOrderId: gwRes.data.client_order_id,
                  paymentUrl: gwRes.data.payment_url,
                  upiIntent: gwRes.data.upi_intent,
                  amount: gwRes.data.amount,
                  expiresAt: gwRes.data.expires_at,
                }
              : null,
            upiDetails: d.upiDetails
              ? {
                  upiId: d.upiDetails.upiId,
                  paymentQrUrl: resolveCrmAssetUrl(d.upiDetails.paymentQrUrl),
                }
              : null,
          },
          clientPortal: {
            loginUrl: SAAMPARK_CLIENT_PORTAL_URL,
            email: String(body.email).trim().toLowerCase(),
          },
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('Order Submission Error:', err);
    return NextResponse.json(
      {
        success: false,
        message: err?.message || 'Internal server error while processing order.',
      },
      { status: 500 }
    );
  }
}
