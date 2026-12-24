import { NextResponse } from 'next/server';
import { publicCrmFetch } from '@/lib/saamparkCrmApi';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const service = String(body.service || '').trim();
    const message = String(body.message || '').trim();

    if (name.length < 2 || phone.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Valid name and phone number are required.' },
        { status: 400 }
      );
    }

    const { status, json } = await publicCrmFetch('/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        businessName: name,
        primaryContact: name,
        phone,
        whatsappPhone: phone,
        ...(email ? { email } : {}),
        message: [service ? `Service: ${service}` : '', message].filter(Boolean).join(' | '),
        source: 'Website Enquiry',
      }),
    });

    if (!json.success) {
      return NextResponse.json(
        { success: false, message: json.message || 'Failed to submit enquiry.' },
        { status: status || 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: json.message || 'Enquiry submitted successfully.',
        data: json.data,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to send message.' },
      { status: 500 }
    );
  }
}
