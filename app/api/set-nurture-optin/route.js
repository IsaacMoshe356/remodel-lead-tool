import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

// Called from the C-lead thank-you screen when they check "keep me in the
// loop." The actual monthly sending job isn't built yet (it needs Twilio +
// a scheduler wired up) — this just captures the choice so it's ready.
export async function POST(request) {
  const { leadId, emailOptin, smsOptin } = await request.json();

  if (!leadId) {
    return NextResponse.json({ error: "Missing leadId." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase
    .from("leads")
    .update({
      email_optin: !!emailOptin,
      sms_optin: !!smsOptin,
      nurture_active: !!emailOptin || !!smsOptin,
    })
    .eq("id", leadId);

  if (error) {
    console.error("Failed to save nurture opt-in:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
