import { getSupabaseServerClient } from "@/lib/supabaseServer";

// Calendly redirects here right after someone actually finishes booking a
// time (configured in Calendly's Event Type → Confirmation Page →
// "Redirect to an external site"). Calendly carries our utm_content
// parameter through from the original scheduling link, which is how we
// know which lead just booked — this is a real "they booked" signal, free,
// no Calendly API/webhook access required.
export async function GET(request) {
  const leadId = request.nextUrl.searchParams.get("utm_content");

  if (leadId) {
    try {
      const supabase = getSupabaseServerClient();
      await supabase.from("leads").update({ booking_confirmed_at: new Date().toISOString() }).eq("id", leadId);
    } catch (err) {
      console.error("Failed to record booking confirmation:", err);
    }
  }

  return new Response(
    `<!doctype html><html><body style="font-family: -apple-system, sans-serif; text-align: center; padding: 60px 20px;">
      <h2>You're all set!</h2>
      <p>Your consultation is booked — we'll see you then.</p>
    </body></html>`,
    { headers: { "Content-Type": "text/html" } }
  );
}
