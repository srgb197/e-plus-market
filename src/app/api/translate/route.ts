import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      from?: "en" | "ar";
      to?: "en" | "ar";
    };
    const text = (body.text || "").trim();
    const from = body.from === "ar" ? "ar" : "en";
    const to = body.to === "en" ? "en" : "ar";

    if (!text) {
      return NextResponse.json({ translated: "" });
    }
    if (from === to) {
      return NextResponse.json({ translated: text });
    }

    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text.slice(0, 450)
    )}&langpair=${from}|${to}`;

    const res = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Translation service unavailable", translated: "" },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      responseData?: { translatedText?: string };
    };
    const translated = data?.responseData?.translatedText?.trim() || "";
    return NextResponse.json({ translated });
  } catch {
    return NextResponse.json(
      { error: "Could not translate right now", translated: "" },
      { status: 502 }
    );
  }
}
