import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

// A one-click unsubscribe link, meant to go straight in every nurture
// email/text (required for any recurring outreach — easy opt-out, no login,
// no form). Visiting this link is enough to stop everything for that lead.
export async function GET(request, { params }) {
  const { leadId } = params;

  try {
    const supabase = getSupabaseServerClient();
    await supabase
      .from("leads")
      .update({ nurture_active: false, email_optin: false, sms_optin: false })
      .eq("id", leadId);
  } catch (err) {
    console.error("Failed to process unsubscribe:", err);
  }

  return new NextResponse(
    `<!doctype html><html><body style="font-family: -apple-system, sans-serif; text-align: center; padding: 60px 20px;">
      <h2>You're unsubscribed</h2>
      <p>We won't check in anymore. If that was a mistake, just reach out directly.</p>
    </body></html>`,
    { headers: { "Content-Type": "text/html" } }
  );
}
