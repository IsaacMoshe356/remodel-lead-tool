// Server-only: emails the lead brief to the remodeler via Resend.

import { Resend } from "resend";

const TIMELINE_LABELS = {
  "0-3": "0–3 months",
  "3-6": "3–6 months",
  "6-12": "6–12 months",
  exploring: "Just exploring",
};

const DECISION_MAKER_LABELS = {
  "just-me": "Just me",
  partner: "Me and a partner",
  "someone-else": "Someone else is involved",
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function sendBriefEmail({
  client,
  grade,
  answers,
  projectTypeLabel,
  summaryText,
  photoFiles,
  adjustmentNote,
  contractorEstimateNote,
}) {
  const resend = new Resend(process.env.RESEND_API_KEY);

  const html = `
    <h2>New ${escapeHtml(grade)}-grade lead: ${escapeHtml(projectTypeLabel)}</h2>
    <p><strong>AI summary for your first call:</strong><br/>${escapeHtml(summaryText).replace(/\n/g, "<br/>")}</p>
    ${
      contractorEstimateNote
        ? `<p><strong>Internal quoting note (not shown to the homeowner):</strong><br/>${escapeHtml(contractorEstimateNote).replace(/\n/g, "<br/>")}</p>`
        : ""
    }
    <hr/>
    <p><strong>Contact</strong><br/>
      Name: ${escapeHtml(answers.name)}<br/>
      Phone: ${escapeHtml(answers.phone)}<br/>
      Email: ${escapeHtml(answers.email)}<br/>
      Zip code: ${escapeHtml(answers.zip)}
    </p>
    <p><strong>All answers</strong><br/>
      Project type: ${escapeHtml(projectTypeLabel)}<br/>
      Owns the home: ${answers.ownsHome === "yes" ? "Yes" : "No"}<br/>
      Timeline: ${escapeHtml(TIMELINE_LABELS[answers.timeline] || answers.timeline)}<br/>
      Budget range: ${escapeHtml(answers.budgetRangeLabel || "N/A")}<br/>
      Decision makers: ${escapeHtml(DECISION_MAKER_LABELS[answers.decisionMaker] || answers.decisionMaker)}<br/>
      Photos attached: ${photoFiles.length}
    </p>
    ${
      adjustmentNote
        ? `<p><strong>Scope adjusted to fit budget</strong><br/>${escapeHtml(adjustmentNote)}</p>`
        : ""
    }
    ${
      answers.description
        ? `<p><strong>In the homeowner's words</strong><br/>${escapeHtml(answers.description).replace(/\n/g, "<br/>")}</p>`
        : ""
    }
  `;

  const attachments = photoFiles.map((photo, index) => ({
    filename: photo.filename || `photo-${index + 1}.jpg`,
    content: photo.base64,
  }));

  await resend.emails.send({
    from: client.fromEmail,
    to: client.notificationEmail,
    subject: `New ${grade}-grade lead: ${projectTypeLabel} (${answers.name})`,
    html,
    attachments,
  });
}
