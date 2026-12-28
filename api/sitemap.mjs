import { statSync } from "node:fs";
import { join } from "node:path";

const CANONICAL_ORIGIN = "https://thiruvilvaa-clinic.vercel.app";

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getLastModifiedIso() {
  try {
    const htmlPath = join(process.cwd(), "index.html");
    const stats = statSync(htmlPath);
    if (stats.mtime.getUTCFullYear() >= 2026) {
      return stats.mtime.toISOString();
    }
  } catch {
    // Fallback below when filesystem mtime is unavailable or pinned by build packing
  }
  return new Date().toISOString();
}

export function GET(request) {
  const reqUrl = new URL(request.url);
  const origin = reqUrl.hostname.endsWith(".vercel.app")
    ? CANONICAL_ORIGIN
    : reqUrl.origin;

  const lastmod = getLastModifiedIso();

  const entries = [
    {
      loc: `${origin}/`,
      changefreq: "weekly",
      priority: "1.0",
      images: [
        {
          loc: `${origin}/clinic.png`,
          title: "Thiruvilva Clinic, Kamuthi — Medical Emblem",
        },
        {
          loc: `${origin}/thiruvilvaa-logo.png`,
          title: "Thiruvilvaa Clinic Logo",
        },
      ],
    },
    {
      loc: `${origin}/?lang=en`,
      changefreq: "weekly",
      priority: "0.9",
      images: [
        {
          loc: `${origin}/clinic.png`,
          title: "Thiruvilva Clinic, Kamuthi — Adult Internal Medicine",
        },
      ],
    },
  ];

  const alternates = [
    { hreflang: "ta-IN", href: `${origin}/` },
    { hreflang: "en-IN", href: `${origin}/?lang=en` },
    { hreflang: "x-default", href: `${origin}/` },
  ];

  const urlNodes = entries
    .map((entry) => {
      const altTags = alternates
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(alt.href)}" />`
        )
        .join("\n");

      const imageTags = (entry.images || [])
        .map(
          (img) =>
            `    <image:image>\n      <image:loc>${escapeXml(img.loc)}</image:loc>\n      <image:title>${escapeXml(img.title)}</image:title>\n    </image:image>`
        )
        .join("\n");

      return [
        "  <url>",
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`,
        `    <priority>${escapeXml(entry.priority)}</priority>`,
        altTags,
        imageTags,
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlNodes}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
