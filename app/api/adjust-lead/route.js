import { NextResponse } from "next/server";
import activeClient from "@/lib/activeClient";
import { generateLeadSummary } from "@/lib/aiSummary";
import { generateContractorEstimate } from "@/lib/contractorEstimate";
import { sendBriefEmail } from "@/lib/sendBriefEmail";
import { sendSms } from "@/lib/sendSms";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

function trackedBookingLink(leadId) {
  return leadId ? `/api/track-click/${leadId}` : activeClient.calendarLink;
}

// Called once a B-lead (whose only problem was budget) is done with the
// quoting-sliders tool — either they picked enough swaps to fit the
// typical range (action "confirm"), or decided to stick with their
// original plan (action "keep-original"). Either way, this is the moment
// the contractor's brief actually gets sent — not at the original
// submission — per Isaac's "don't notify the contractor until the
// customer is done adjusting" requirement.
export async function POST(request) {
  const body = await request.json();
  const { leadId, selectedSavings, action } = body;

  if (!leadId || !["confirm", "keep-original"].includes(action)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const { data: lead, error: fetchError } = await supabase.from("leads").select("*").eq("id", leadId).single();
  if (fetchError || !lead) {
    return NextResponse.json({ error: "We couldn't find that submission." }, { status: 404 });
  }

  // Idempotency: if this lead's brief already went out (e.g. a duplicate
  // click), don't send everything twice — just report the stored outcome.
  if (lead.brief_sent) {
    return NextResponse.json({
      grade: lead.grade,
      calendarLink: trackedBookingLink(leadId),
      planningGuideMessage: activeClient.planningGuideMessage,
    });
  }

  const swapOptions = activeClient.budgetSwapOptions?.[lead.project_type] || [];
  let totalSavings = 0;
  const chosenSwaps = [];
  if (action === "confirm" && selectedSavings && typeof selectedSavings === "object") {
    for (const option of swapOptions) {
      const raw = Number(selectedSavings[option.id]) || 0;
      const clamped = Math.max(0, Math.min(raw, option.maxSavings));
      if (clamped > 0) {
        totalSavings += clamped;
        chosenSwaps.push(`${option.label} (-$${clamped.toLocaleString()})`);
      }
    }
  }

  const qualifiesForA = action === "confirm" && totalSavings >= (activeClient.assumedOverBudgetGap || Infinity);
  const finalGrade = qualifiesForA ? "A" : lead.grade;

  const adjustmentNote =
    chosenSwaps.length > 0
      ? `${chosenSwaps.join("; ")}. Total estimated savings: $${totalSavings.toLocaleString()}.`
      : null;

  const projectTypeConfig = activeClient.priceRanges[lead.project_type];
  const projectTypeLabel = projectTypeConfig ? projectTypeConfig.label : lead.project_type;

  const answers = {
    description: lead.description,
    ownsHome: lead.owns_home,
    timeline: lead.timeline,
    budgetFit: qualifiesForA ? "yes" : lead.budget_fit,
    budgetRangeLabel: null,
    decisionMaker: lead.decision_maker,
    zip: lead.zip,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
  };

  try {
    const summaryText = await generateLeadSummary({ answers, projectTypeLabel, photoFiles: [], adjustmentNote });
    const contractorEstimateNote = await generateContractorEstimate({
      answers,
      projectTypeLabel,
      priceRange: projectTypeConfig,
      adjustmentNote,
    });
    await sendBriefEmail({
      client: activeClient,
      grade: finalGrade,
      answers,
      projectTypeLabel,
      summaryText,
      photoFiles: [],
      adjustmentNote,
      contractorEstimateNote,
    });

    if (finalGrade === "A") {
      await sendSms({
        to: activeClient.contractorPhone,
        body: `New A-lead: ${answers.name} (${answers.phone}) — ${projectTypeLabel}, adjusted to fit budget. Action needed: check your email for the full brief and reach out.`,
      });
    }
  } catch (err) {
    console.error("Failed to generate summary or send brief email (adjust-lead):", err);
    return NextResponse.json(
      { error: "We couldn't submit your adjustments right now. Please try again in a moment." },
      { status: 500 }
    );
  }

  const { error: updateError } = await supabase
    .from("leads")
    .update({
      grade: finalGrade,
      brief_sent: true,
      adjustments_summary: adjustmentNote,
      adjusted_savings: totalSavings || null,
    })
    .eq("id", leadId);
  if (updateError) console.error("Failed to update lead after adjustment:", updateError);

  return NextResponse.json({
    grade: finalGrade,
    calendarLink: trackedBookingLink(leadId),
    planningGuideMessage: activeClient.planningGuideMessage,
  });
}
