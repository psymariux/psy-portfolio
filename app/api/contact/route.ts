import { contactEmail } from "@/config/portfolio";
import { isAllowedOrigin, letter, validateContact } from "@/lib/contact";

// Instance-local abuse guard. Use an edge/distributed limiter for a high-traffic deployment.
const attempts = new Map<string, { count: number; expires: number }>();
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!isAllowedOrigin(origin, request.headers.get("host"))) return Response.json({ success: false, message: "Send your message from the portfolio." }, { status: 403 });
  const address = (request.headers.get("x-vercel-forwarded-for") || request.headers.get("x-forwarded-for") || "local").split(",")[0].trim().slice(0, 100);
  const now = Date.now();
  for (const [key, value] of attempts) if (value.expires < now) attempts.delete(key);
  if (attempts.size >= 4096 && !attempts.has(address)) return Response.json({ success: false, message: "The letterbox is busy. Try again shortly." }, { status: 429 });
  const attempt = attempts.get(address) || { count: 0, expires: now + 60000 };
  attempt.count++; attempts.set(address, attempt);
  if (attempt.count > 5) return Response.json({ success: false, message: "Too many attempts. Please wait one minute." }, { status: 429, headers: { "Retry-After": "60" } });
  if (Number(request.headers.get("content-length") || 0) > 12000) return Response.json({ success: false, message: "Message is too long." }, { status: 413 });
  let data;
  try { const text = await request.text(); if (text.length > 12000) throw new Error("size"); data = validateContact(JSON.parse(text)); } catch { return Response.json({ success: false, message: "The message could not be read. Please try again." }, { status: 400 }); }
  if (!data) return Response.json({ success: false, message: "Check your name, email and message (10-1800 characters)." }, { status: 400 });
  if (data.website) return Response.json({ success: false, message: "Message rejected." }, { status: 400 });
  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ success: false, message: "The letterbox is not connected yet." }, { status: 503 });
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "psy-portfolio/1.0" }, signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ from: process.env.CONTACT_FROM || `PsyMariux portfolio <portfolio@psymariux.dev>`, to: [contactEmail], reply_to: [data.email], ...letter(data) }),
    });
    if (!response.ok) throw new Error(`Resend answered ${response.status}`);
    return Response.json({ success: true });
  } catch (error) {
    console.error("A letter was not delivered.", error instanceof Error ? error.message : "");
    return Response.json({ success: false, message: `Your letter was not delivered. Please try again, or write to ${contactEmail}.` }, { status: 502 });
  }
}
