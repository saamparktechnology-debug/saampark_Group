import { NextResponse } from 'next/server';
import { publicCrmFetch, resolveCrmAssetUrl } from '@/lib/saamparkCrmApi';

const CATEGORY_SLUG_MAP: Record<string, { primaryCategory: string; sector: string; group: 'technology' | 'consultancy' }> = {
  'website-development': { primaryCategory: 'web-services', sector: 'web-development', group: 'technology' },
  'software-development': { primaryCategory: 'software-services', sector: 'software-development', group: 'technology' },
  'android-ios-application': { primaryCategory: 'application-services', sector: 'mobile-app-development', group: 'technology' },
  'digital-marketing': { primaryCategory: 'digital-marketing', sector: 'digital-marketing', group: 'technology' },
  'domain-service': { primaryCategory: 'hosting-services', sector: 'cloud-hosting', group: 'technology' },
  'cloud-service': { primaryCategory: 'hosting-services', sector: 'cloud-hosting', group: 'technology' },
  'maintenance-service': { primaryCategory: 'maintenance-services', sector: 'maintenance-amc', group: 'technology' },
  'cloud-and-maintenance-service': { primaryCategory: 'hosting-services', sector: 'cloud-hosting', group: 'technology' },
  'ai-video-production': { primaryCategory: 'ai-video', sector: 'ai-video-production', group: 'technology' },
  'legal-compliance-services': { primaryCategory: 'legal', sector: 'legal-compliance', group: 'consultancy' },
};

export async function GET() {
  try {
    const [overviewRes, categoriesRes, servicesRes] = await Promise.all([
      publicCrmFetch('/overview'),
      publicCrmFetch<any[]>('/categories'),
      publicCrmFetch<any[]>('/services?limit=100'),
    ]);

    if (!servicesRes.json?.success) {
      return NextResponse.json(
        { success: false, message: servicesRes.json?.message || 'CRM catalog sync unavailable' },
        { status: servicesRes.status || 502 }
      );
    }

    const rawServices = Array.isArray(servicesRes.json.data) ? servicesRes.json.data : [];
    const rawCategories = Array.isArray(categoriesRes.json?.data) ? categoriesRes.json.data : [];

    const mappedProducts = rawServices.map((s: any) => {
      const catSlug = String(s.category?.slug || '').toLowerCase();
      const mapping = CATEGORY_SLUG_MAP[catSlug] || {
        primaryCategory: 'web-services',
        sector: catSlug || 'solutions',
        group: 'technology' as const,
      };
      const priceNum = Number(s.startingPrice ?? 0);
      return {
        id: s.id,
        crmServiceId: s.id,
        code: s.code,
        name: s.name,
        shortName: s.name,
        slug: s.slug,
        companyId: mapping.group === 'consultancy' ? 'consultancy' : 'tech',
        group: mapping.group,
        entity: mapping.group === 'consultancy' ? 'scs' : 'str',
        primaryCategory: mapping.primaryCategory,
        category: s.category?.name || mapping.primaryCategory,
        sector: mapping.sector,
        startingPrice: Number.isFinite(priceNum) ? priceNum : 0,
        priceType: s.serviceType === 'SUBSCRIPTION' ? 'monthly' : 'one-time',
        deliveryDays: s.deliveryDays || 7,
        isFeatured: Boolean(s.isFeatured),
        image: resolveCrmAssetUrl(s.thumbnailUrl) || '/assets/images/website-dev.jpg',
        description: s.shortDescription || `${s.name} by Saampark Technology & Research.`,
        gstRatePercent: s.gstRatePercent ?? 18,
        hsnSacCode: s.hsnSacCode || '998314',
        plansSummary: s.plansSummary || null,
      };
    });

    const tech = mappedProducts.filter((p) => p.companyId === 'tech');
    const consultancy = mappedProducts.filter((p) => p.companyId === 'consultancy');

    return NextResponse.json(
      {
        success: true,
        data: {
          overview: overviewRes.json?.data || null,
          categories: rawCategories,
          products: { tech, consultancy },
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Catalog fetch failed' },
      { status: 500 }
    );
  }
}
