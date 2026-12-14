// ---------------------------------------------------------------------------
// CLIENT CONFIG — "Demo Remodeling Co."
//
// This is the ONLY file you should need to edit to set this tool up for a
// new remodeling client. Copy this file (e.g. `smithRemodeling.js`), change
// the values below, then point lib/activeClient.js at the new file.
//
// Nothing in this file is secret — it's safe for it to be visible in the
// browser (the homeowner's form reads priceRanges and businessName from
// here). Real secrets (API keys) live only in .env.local, never here.
// ---------------------------------------------------------------------------

const demoRemodelingCo = {
  // A short id used in logs to tell clients apart later if you run more than one.
  id: "demo-remodeling-co",

  // Shown on the form.
  businessName: "Demo Remodeling Co.",

  // Hex color used for buttons/accents on the form.
  brandColor: "#1f6f50",

  // Where the lead brief email gets sent. During local testing, put your
  // own email here so you can see what the remodeler would receive.
  notificationEmail: "ihmoshe@icloud.com",

  // Where the "new A-lead" text message goes. During testing, use your own
  // phone — Twilio sends FROM its own number TO this one, so this stays
  // your real personal number either way, nothing changes about it.
  contractorPhone: "+16126079251",

  // The "from" address Resend sends as. While testing, Resend lets you use
  // "onboarding@resend.dev" with no setup. For a real client, verify their
  // own domain in Resend and put a real address here (see README).
  fromEmail: "Demo Remodeling Co. <onboarding@resend.dev>",

  // Where A and B leads go to book a consultation.
  calendarLink: "https://calendly.com/ihmoshe/quote-demo",

  // Zip codes this business serves. Keep it a plain list of 5-digit strings.
  serviceAreaZips: ["55441", "55442", "55446", "55447", "55340", "55391"],

  // Typical price range per project type, shown to the homeowner as
  // "Kitchens with us usually run $45K–$90K. Does that fit?"
  // Set low/high to null for a project type to skip the budget-fit question
  // for it (used below for "Other", since there's no typical range).
  priceRanges: {
    kitchen: { label: "Kitchen", low: 45000, high: 90000 },
    bathroom: { label: "Bathroom", low: 20000, high: 45000 },
    basement: { label: "Basement", low: 35000, high: 75000 },
    "whole-home": { label: "Whole home", low: 100000, high: 250000 },
    other: { label: "Other", low: null, high: null },
  },

  // Short planning-guide message shown to C-grade leads instead of a
  // booking button. Placeholder text — swap in a real guide/PDF link later.
  planningGuideMessage:
    "Thanks for sharing your project! Based on your answers, we think a bit more planning time could help before a consultation. We've put together a short guide on getting your project ready — we'll follow up by email soon.",

  // A downloadable "what this really costs" guide + planning checklist for
  // C-grade leads. The cost guide is currently a single Kitchen-flavored
  // doc shown to every project type (DEMO SIMPLIFICATION — a real launch
  // would want one per project type). planningChecklistUrl still has no
  // content yet.
  costGuideUrl: "/guides/kitchen-cost-guide.docx",
  planningChecklistUrl: null,

  // ---------------------------------------------------------------------
  // B-LEAD QUOTING SLIDERS — DEMO DATA, NOT REAL.
  // Each project type gets 2-3 "swap this for that" options a homeowner
  // can pick to reduce their project cost, each with a min-max savings
  // range. These numbers are invented for the demo per Isaac's go-ahead —
  // before a real launch, replace every value below with the contractor's
  // actual pricing. "Other" has no entry because it has no price range
  // (see priceRanges above), so the slider tool never applies to it.
  // ---------------------------------------------------------------------
  budgetSwapOptions: {
    kitchen: [
      { id: "cabinets", label: "Reface cabinets instead of replacing them", minSavings: 2000, maxSavings: 4000 },
      { id: "counters", label: "Laminate counters instead of quartz", minSavings: 3000, maxSavings: 6000 },
      { id: "flooring", label: "Keep the existing flooring", minSavings: 1500, maxSavings: 3500 },
    ],
    bathroom: [
      { id: "vanity", label: "Refinish the vanity instead of replacing it", minSavings: 800, maxSavings: 1800 },
      { id: "tile", label: "Standard tile instead of custom tile work", minSavings: 1500, maxSavings: 3500 },
      { id: "fixtures", label: "Keep the existing plumbing layout", minSavings: 1200, maxSavings: 2800 },
    ],
    basement: [
      { id: "flooring", label: "Carpet instead of luxury vinyl plank", minSavings: 1500, maxSavings: 3000 },
      { id: "bar", label: "Skip the wet bar (wire for one later instead)", minSavings: 3000, maxSavings: 6000 },
      { id: "ceiling", label: "Drop ceiling instead of a drywall finish", minSavings: 2000, maxSavings: 4000 },
    ],
    "whole-home": [
      { id: "phasing", label: "Phase the project over two stages", minSavings: 8000, maxSavings: 15000 },
      { id: "finishes", label: "Mid-grade instead of premium finishes throughout", minSavings: 10000, maxSavings: 20000 },
      { id: "layout", label: "Keep the existing floor plan (no wall moves)", minSavings: 5000, maxSavings: 12000 },
    ],
  },

  // DEMO PLACEHOLDER: when a homeowner picks "a bit higher than planned,"
  // we don't actually know a real number for their project, so this is how
  // far over the typical range we assume they are, purely so the sliders
  // have something concrete to work against. Replace with the contractor's
  // real estimating logic before launch.
  assumedOverBudgetGap: 12000,
};

export default demoRemodelingCo;
