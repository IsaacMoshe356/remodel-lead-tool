import { NextResponse } from "next/server";
import activeClient from "@/lib/activeClient";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

// A homeowner's "Book your consultation" button points here instead of
// straight at the calendar link. We record the click, tag the lead's id
// onto the Calendly link (Calendly carries utm_content through to the
// "redirect after booking" URL — see app/api/confirm-booking/route.js,
// which is how we find out they actually booked, not just clicked),
// then send them on.
export async function GET(request, { params }) {
  const { leadId } = params;

  try {
    const supabase = getSupabaseServerClient();
    await supabase.from("leads").update({ booking_clicked_at: new Date().toISOString() }).eq("id", leadId);
  } catch (err) {
    console.error("Failed to record booking click:", err);
  }

  const taggedLink = `${activeClient.calendarLink}?utm_content=${encodeURIComponent(leadId)}`;
  return NextResponse.redirect(taggedLink);
}
