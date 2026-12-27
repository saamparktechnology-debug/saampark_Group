export interface DmPackageDeliverable {
  title: string;
  targetCount: number;
  unitLabel: string;
}

export interface DmPackagePreset {
  id: string;
  label: string;
  price: number;
  views: string;
  items: DmPackageDeliverable[];
}

export const SAAMPARK_DM_PACKAGES: DmPackagePreset[] = [
  {
    id: "pkg-01",
    label: "Package 01 – Start",
    price: 1999,
    views: "10K Views/mo",
    items: [
      { title: "Premium Social Media Posts", targetCount: 8, unitLabel: "Posts" },
      { title: "AI Reel", targetCount: 1, unitLabel: "Reel" },
      { title: "Story Designs", targetCount: 5, unitLabel: "Stories" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
    ],
  },
  {
    id: "pkg-02",
    label: "Package 02 – Grow",
    price: 3999,
    views: "20K–30K Views • 5–10 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 12, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 3, unitLabel: "Reels" },
      { title: "Story Designs", targetCount: 12, unitLabel: "Stories" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook & Instagram Management", targetCount: 1, unitLabel: "Month" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    id: "pkg-03",
    label: "Package 03 – Boost",
    price: 5999,
    views: "60K–80K Views • 15–18 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 16, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 4, unitLabel: "Reels" },
      { title: "AI / Promotional Video (30 Sec)", targetCount: 1, unitLabel: "Video" },
      { title: "Story Designs", targetCount: 16, unitLabel: "Stories" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    id: "pkg-04",
    label: "Package 04 – Business Pro",
    price: 9999,
    views: "120K Views • 30–35 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 20, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 6, unitLabel: "Reels" },
      { title: "AI / Promotional Videos (30-60 Sec)", targetCount: 2, unitLabel: "Videos" },
      { title: "Story Updates", targetCount: 20, unitLabel: "Stories" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    id: "pkg-05",
    label: "Package 05 – Business Plus",
    price: 11999,
    views: "120K–150K Views • 35–40 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 24, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 6, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    id: "pkg-06",
    label: "Package 06 – Business Elite",
    price: 14999,
    views: "140K–160K Views • 45–55 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 30, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 8, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    id: "pkg-07",
    label: "Package 07 – Enterprise",
    price: 19999,
    views: "200K–230K Views • 60–70 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 30, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 10, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Posts", targetCount: 2, unitLabel: "Posts" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    id: "pkg-08",
    label: "Package 08 – Enterprise Plus",
    price: 25999,
    views: "230K–250K Views • 120–150 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 35, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 12, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 4, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Post", targetCount: 2, unitLabel: "Posts" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    id: "pkg-09",
    label: "Package 09 – Ultimate Growth",
    price: 29999,
    views: "300K+ Views • 120–300 Leads",
    items: [
      { title: "Premium Social Media Posts", targetCount: 40, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 14, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 4, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Post", targetCount: 2, unitLabel: "Posts" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
];
