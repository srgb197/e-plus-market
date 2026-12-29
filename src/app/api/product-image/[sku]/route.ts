import { NextRequest, NextResponse } from "next/server";

const CATEGORY_STYLES: Record<
  string,
  { bg: string; plate: string; accent: string; ink: string; label: string }
> = {
  electronics: { bg: "#EFF2F7", plate: "#FFFFFF", accent: "#071A4A", ink: "#071A4A", label: "Electronics" },
  audio: { bg: "#ECEFF4", plate: "#FFFFFF", accent: "#1E293B", ink: "#0F172A", label: "Audio & Tech" },
  fashion: { bg: "#F4F1F1", plate: "#FFFFFF", accent: "#D60A1E", ink: "#1F2937", label: "Fashion & Bags" },
  beauty: { bg: "#F5F0F2", plate: "#FFFFFF", accent: "#9F1239", ink: "#1F2937", label: "Beauty" },
  "personal-care": { bg: "#EEF3F4", plate: "#FFFFFF", accent: "#0F4C5C", ink: "#0F2930", label: "Personal Care" },
  home: { bg: "#F1F3F5", plate: "#FFFFFF", accent: "#334155", ink: "#0F172A", label: "Home" },
};

function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getIllustration(cat: string, accent: string, variant: number): string {
  const secondary = variant % 2 === 0 ? "#071A4A" : "#D60A1E";
  switch (cat) {
    case "electronics":
      return `
        <rect x="218" y="96" width="164" height="296" rx="18" fill="${accent}" />
        <rect x="228" y="112" width="144" height="260" rx="10" fill="#F8FAFC" />
        <rect x="272" y="122" width="56" height="6" rx="3" fill="#CBD5E1" />
        <rect x="248" y="156" width="104" height="72" rx="6" fill="#E2E8F0" />
        <rect x="248" y="246" width="46" height="46" rx="6" fill="${secondary}" opacity="0.9" />
        <rect x="306" y="246" width="46" height="46" rx="6" fill="#CBD5E1" />
        <rect x="248" y="310" width="104" height="12" rx="2" fill="#CBD5E1" />
        <rect x="248" y="330" width="72" height="10" rx="2" fill="#E2E8F0" />
      `;
    case "audio":
      return `
        <path d="M180 264 C180 156, 420 156, 420 264" fill="none" stroke="${accent}" stroke-width="26" stroke-linecap="butt" />
        <path d="M188 264 C188 172, 412 172, 412 264" fill="none" stroke="#CBD5E1" stroke-width="4" />
        <rect x="150" y="246" width="60" height="122" rx="18" fill="${accent}" />
        <rect x="196" y="256" width="20" height="102" rx="8" fill="#334155" />
        <rect x="390" y="246" width="60" height="122" rx="18" fill="${accent}" />
        <rect x="384" y="256" width="20" height="102" rx="8" fill="#334155" />
        <rect x="164" y="278" width="6" height="58" fill="${secondary}" />
        <rect x="430" y="278" width="6" height="58" fill="${secondary}" />
      `;
    case "fashion":
      return `
        <path d="M244 168 C244 106, 356 106, 356 168" fill="none" stroke="${accent}" stroke-width="18" stroke-linecap="square" />
        <polygon points="184,168 416,168 432,374 168,374" fill="${accent}" />
        <polygon points="184,168 232,168 220,374 168,374" fill="#000000" opacity="0.12" />
        <rect x="252" y="248" width="96" height="52" fill="#FFFFFF" opacity="0.95" />
        <rect x="268" y="266" width="64" height="5" fill="#071A4A" />
        <rect x="268" y="279" width="42" height="5" fill="${secondary}" />
      `;
    case "beauty":
      return `
        <rect x="242" y="246" width="116" height="136" fill="#071A4A" />
        <rect x="252" y="218" width="96" height="28" fill="#D4AF37" />
        <path d="M264 218 L264 134 C264 114, 336 96, 336 128 L336 218 Z" fill="${accent}" />
        <path d="M276 218 L276 142 L292 134 L292 218 Z" fill="#FFFFFF" opacity="0.22" />
        <rect x="242" y="284" width="116" height="6" fill="#D4AF37" />
      `;
    case "personal-care":
      return `
        <rect x="278" y="102" width="44" height="26" rx="4" fill="#071A4A" />
        <rect x="246" y="102" width="64" height="12" rx="4" fill="#071A4A" />
        <rect x="290" y="128" width="20" height="32" fill="#CBD5E1" />
        <rect x="220" y="160" width="160" height="224" rx="22" fill="${accent}" />
        <rect x="240" y="212" width="120" height="114" fill="#FFFFFF" opacity="0.96" />
        <rect x="256" y="236" width="88" height="6" fill="#071A4A" />
        <rect x="256" y="252" width="64" height="5" fill="${secondary}" />
        <rect x="256" y="274" width="88" height="4" fill="#CBD5E1" />
        <rect x="256" y="286" width="72" height="4" fill="#E2E8F0" />
      `;
    default:
      return `
        <polygon points="300,118 430,176 300,234 170,176" fill="#D4B895" />
        <polygon points="170,176 300,234 300,382 170,324" fill="#B8976F" />
        <polygon points="430,176 300,234 300,382 430,324" fill="#C7A984" />
        <polygon points="274,130 326,154 274,178 222,154" fill="#FFFFFF" opacity="0.55" />
        <polygon points="282,226 318,242 318,298 282,282" fill="#071A4A" />
        <rect x="190" y="270" width="46" height="8" fill="#D60A1E" transform="skewY(24)" />
      `;
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ sku: string }> }
) {
  const { sku } = await context.params;
  const search = req.nextUrl.searchParams;
  const cat = search.get("cat") || "home";
  const name = search.get("name") || "Market Item";
  const brand = search.get("brand") || "E-Plus";
  const variant = Number(search.get("variant") || "0") || 0;

  const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.home;
  const illustration = getIllustration(cat, style.accent, variant);
  const safeSku = escapeXml(sku.toUpperCase());
  const safeBrand = escapeXml(brand);
  const safeName = escapeXml(name.length > 26 ? `${name.slice(0, 26)}…` : name);
  const safeLabel = escapeXml(style.label);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600" role="img" aria-label="${safeBrand} ${safeName}">
  <rect width="600" height="600" fill="${style.bg}" />
  <rect x="36" y="36" width="528" height="444" fill="${style.plate}" stroke="#D9E0EA" stroke-width="1.5" />
  <line x1="36" y1="480" x2="564" y2="480" stroke="#D9E0EA" stroke-width="1.5" />
  <rect x="36" y="36" width="8" height="44" fill="#D60A1E" />
  <text x="58" y="64" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#435066">${safeLabel}</text>
  <text x="544" y="64" text-anchor="end" font-family="ui-monospace, SFMono-Regular, monospace" font-size="13" fill="#68758A">${safeSku}</text>
  <ellipse cx="300" cy="404" rx="126" ry="14" fill="#071A4A" opacity="0.06" />
  ${illustration}
  <text x="36" y="520" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="500" fill="#68758A">${safeBrand}</text>
  <text x="36" y="550" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="600" fill="#0B1221">${safeName}</text>
  <rect x="516" y="526" width="48" height="6" fill="#071A4A" />
  <rect x="536" y="538" width="28" height="6" fill="#D60A1E" />
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      ETag: `"${safeSku}-${variant}"`,
    },
  });
}
