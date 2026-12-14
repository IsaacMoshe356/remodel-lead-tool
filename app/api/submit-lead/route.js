import { NextResponse } from "next/server";
import activeClient from "@/lib/activeClient";
import { gradeLead } from "@/lib/grading";
import { generateLeadSummary } from "@/lib/aiSummary";
import { generateContractorEstimate } from "@/lib/contractorEstimate";
import { sendBriefEmail } from "@/lib/sendBriefEmail";
import { sendSms } from "@/lib/sendSms";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024; // 8MB per photo

function trackedBookingLink(leadId) {
  // Wrapping the calendar link in our own redirect lets us record that a
  // lead clicked through to book, before sending them on to the real
  // calendar link. See app/api/track-click/[leadId]/route.js.
  return leadId ? `/api/track-click/${leadId}` : activeClient.calendarLink;
}

export async function POST(request) {
  const formData = await request.formData();

  // Spam trap: a real visitor never sees or fills this field (see LeadForm.js).
  // If it's filled, silently pretend to succeed so bots don't learn to probe further.
  if (formData.get("website")) {
    return NextResponse.json({
      grade: "C",
      calendarLink: activeClient.calendarLink,
      planningGuideMessage: activeClient.planningGuideMessage,
    });
  }

  const answers = {
    projectType: formData.get("projectType"),
    description: formData.get("description") || "",
    ownsHome: formData.get("ownsHome"),
    timeline: formData.get("timeline"),
    budgetFit: formData.get("budgetFit") || null, // null when the project type has no price range (e.g. "Other")
    budgetRangeLabel: formData.get("budgetRangeLabel") || null,
    decisionMaker: formData.get("decisionMaker"),
    zip: formData.get("zip"),
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
  };

  const requiredFields = [
    "projectType",
    "description",
    "ownsHome",
    "timeline",
    "decisionMaker",
    "zip",
    "name",
    "phone",
    "email",
  ];
  const missing = requiredFields.filter((field) => !answers[field]);
  if (missing.length > 0) {
    return NextResponse.json({ error: `Missing required fields: ${missing.join(", ")}` }, { status: 400 });
  }

  const projectTypeConfig = activeClient.priceRanges[answers.projectType];
  const projectTypeLabel = projectTypeConfig ? projectTypeConfig.label : answers.projectType;

  // Collect photos (optional, up to 3) as base64 — used for both the AI
  // summary and the email attachment, then discarded when this request ends.
  const photoEntries = formData.getAll("photos").slice(0, MAX_PHOTOS);
  const photoFiles = [];
  for (const entry of photoEntries) {
    if (typeof entry === "string" || entry.size === 0) continue;
    if (entry.size > MAX_PHOTO_BYTES) {
      return NextResponse.json({ error: `"${entry.name}" is too large. Please use photos under 8MB.` }, { status: 400 });
    }
    const arrayBuffer = await entry.arrayBuffer();
    photoFiles.push({
      filename: entry.name,
      mimeType: entry.type || "image/jpeg",
      base64: Buffer.from(arrayBuffer).toString("base64"),
    });
  }

  const grade = gradeLead({
    timeline: answers.timeline,
    budgetFit: answers.budgetFit,
    zip: answers.zip,
    serviceAreaZips: activeClient.serviceAreaZips,
  });

  // A "B" lead whose only problem is budget gets a shot at the interactive
  // quoting-sliders tool before we send anything to the contractor — see
  // app/api/adjust-lead/route.js for what happens when they finish with it.
  const swapOptions = activeClient.budgetSwapOptions?.[answers.projectType];
  const needsAdjustment = grade === "B" && answers.budgetFit === "higher" && !!swapOptions;

  const supabase = getSupabaseServerClient();
  let leadId = null;
  try {
    const { data, error } = await supabase
      .from("leads")
      .insert({
        client_id: activeClient.id,
        project_type: answers.projectType,
        description: answers.description,
        owns_home: answers.ownsHome,
        grade,
        timeline: answers.timeline,
        budget_fit: answers.budgetFit,
        decision_maker: answers.decisionMaker,
        zip: answers.zip,
        name: answers.name,
        phone: answers.phone,
        email: answers.email,
        brief_sent: false,
      })
      .select()
      .single();
    if (error) throw error;
    leadId = data.id;
  } catch (err) {
    console.error("Failed to log lead to Supabase:", err);
  }

  if (needsAdjustment && leadId) {
    return NextResponse.json({ grade, needsAdjustment: true, leadId });
  }

  // The AI summary and the email are the two steps most likely to fail
  // (missing/invalid API key, service outage, etc). If either throws, we
  // still want the homeowner to see a clean error message instead of a
  // crashed page, so this is wrapped in its own try/catch.
  try {
    const summaryText = await generateLeadSummary({ answers, projectTypeLabel, photoFiles });
    const contractorEstimateNote = await generateContractorEstimate({
      answers,
      projectTypeLabel,
      priceRange: projectTypeConfig,
    });
    await sendBriefEmail({
      client: activeClient,
      grade,
      answers,
      projectTypeLabel,
      summaryText,
      photoFiles,
      contractorEstimateNote,
    });

    if (grade === "A") {
      await sendSms({
        to: activeClient.contractorPhone,
        body: `New A-lead: ${answers.name} (${answers.phone}) — ${projectTypeLabel}. Action needed: check your email for the full brief and reach out.`,
      });
    }
  } catch (err) {
    console.error("Failed to generate summary or send brief email:", err);
    return NextResponse.json(
      { error: "We couldn't submit your project right now. Please try again in a moment." },
      { status: 500 }
    );
  }

  if (leadId) {
    const { error } = await supabase.from("leads").update({ brief_sent: true }).eq("id", leadId);
    if (error) console.error("Failed to mark brief_sent:", error);
  }

  return NextResponse.json({
    grade,
    calendarLink: trackedBookingLink(leadId),
    planningGuideMessage: activeClient.planningGuideMessage,
    leadId,
  });
}
