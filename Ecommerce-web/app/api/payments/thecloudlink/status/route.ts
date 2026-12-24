import { NextResponse } from 'next/server';
import { getCloudlinkOrderStatus } from '@/lib/thecloudlink';
import { publicCrmFetch } from '@/lib/saamparkCrmApi';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const gatewayOrderId = searchParams.get('gatewayOrderId') || '';
    const orderNo = searchParams.get('orderNo') || '';
    const accessToken = searchParams.get('accessToken') || '';

    if (!gatewayOrderId) {
      return NextResponse.json(
        { success: false, message: 'gatewayOrderId is required.' },
        { status: 400 }
      );
    }

    const gw = await getCloudlinkOrderStatus(gatewayOrderId);
    if (!gw.ok) {
      return NextResponse.json(
        { success: false, message: gw.message },
        { status: 502 }
      );
    }

    let crmSynced = false;
    if (gw.data.status === 'paid' && orderNo && accessToken) {
      const proofRes = await publicCrmFetch('/checkout/submit-payment-proof', {
        method: 'POST',
        body: JSON.stringify({
          orderNo,
          accessToken,
          paymentMode: 'UPI',
          paymentReference: String(gw.data.utr || gw.data.submitted_utr || gw.data.order_id),
          amountPaid: Number(gw.data.amount || 1),
          notes: `Auto-verified via upi.thecloudlink.in (Order ${gw.data.order_id})`,
        }),
      });
      crmSynced = proofRes.json?.success === true;
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          gatewayOrderId: gw.data.order_id,
          status: gw.data.status,
          amount: gw.data.amount,
          utr: gw.data.utr || gw.data.submitted_utr || null,
          paidAt: gw.data.paid_at || null,
          crmSynced,
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to check payment status.' },
      { status: 500 }
    );
  }
}
