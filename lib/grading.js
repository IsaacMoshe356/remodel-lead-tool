// ---------------------------------------------------------------------------
// LEAD GRADING RULES — plain if/else, no AI involved on purpose.
//
// This is the one place to edit if you want to change how a lead gets
// graded A, B, or C. Each rule is spelled out below in plain English next
// to the code.
// ---------------------------------------------------------------------------

// Timelines that count as "soon" for grading purposes.
const SOON_TIMELINES = ["0-3", "3-6"];

export function gradeLead({ timeline, budgetFit, zip, serviceAreaZips }) {
  const cleanZip = (zip || "").trim();
  const zipInServiceArea = serviceAreaZips.includes(cleanZip);

  // C — the budget clearly doesn't fit, or we don't serve that zip.
  // These are the two "this probably isn't a fit" signals.
  if (budgetFit === "no" || !zipInServiceArea) {
    return "C";
  }

  // A — budget fits, project is happening soon, and it's in the service area.
  if (budgetFit === "yes" && SOON_TIMELINES.includes(timeline) && zipInServiceArea) {
    return "A";
  }

  // B — everything else that isn't an outright C (e.g. budget "a bit
  // higher than planned", a longer timeline, or "just exploring").
  return "B";
}
