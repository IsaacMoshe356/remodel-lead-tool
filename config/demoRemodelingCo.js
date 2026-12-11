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

  // The "from" address Resend sends as. While testing, Resend lets you use
  // "onboarding@resend.dev" with no setup. For a real client, verify their
  // own domain in Resend and put a real address here (see README).
  fromEmail: "Demo Remodeling Co. <onboarding@resend.dev>",

  // Where A and B leads go to book a consultation.
  calendarLink: "https://calendly.com/demo-remodeling-co/consultation",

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
};

export default demoRemodelingCo;
