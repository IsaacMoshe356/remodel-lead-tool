"use client";

import { useState } from "react";
import AdjustmentTool from "./AdjustmentTool";

const PROJECT_TYPES = [
  { value: "kitchen", label: "Kitchen" },
  { value: "bathroom", label: "Bathroom" },
  { value: "basement", label: "Basement" },
  { value: "whole-home", label: "Whole home" },
  { value: "other", label: "Other" },
];

const TIMELINE_OPTIONS = [
  { value: "0-3", label: "0–3 months" },
  { value: "3-6", label: "3–6 months" },
  { value: "6-12", label: "6–12 months" },
  { value: "exploring", label: "Just exploring" },
];

const DECISION_MAKER_OPTIONS = [
  { value: "just-me", label: "Just me" },
  { value: "partner", label: "Me and a partner" },
  { value: "someone-else", label: "Someone else" },
];

const MAX_PHOTOS = 3;

export default function LeadForm({ client }) {
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const [projectType, setProjectType] = useState("");
  const [photos, setPhotos] = useState([]);
  const [description, setDescription] = useState("");
  const [ownsHome, setOwnsHome] = useState("");
  const [timeline, setTimeline] = useState("");
  const [budgetFit, setBudgetFit] = useState("");
  const [budgetRangeLabel, setBudgetRangeLabel] = useState("");
  const [decisionMaker, setDecisionMaker] = useState("");
  const [zip, setZip] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState(""); // spam trap — real visitors never see or fill this

  const priceRange = projectType ? client.priceRanges[projectType] : null;
  const hasPriceRange = !!(priceRange && priceRange.low != null && priceRange.high != null);

  // Turn the client's single typical range into three selectable buckets,
  // e.g. "Under $45K" / "$45K–$90K" / "Over $90K". The middle bucket is the
  // "fits" case; grading.js only ever looks at the yes/higher/no code below.
  const formatK = (n) => `$${Math.round(n / 1000)}K`;
  const budgetRanges = hasPriceRange
    ? [
        { value: "no", label: `Under ${formatK(priceRange.low)}` },
        { value: "yes", label: `${formatK(priceRange.low)}–${formatK(priceRange.high)}` },
        { value: "higher", label: `Over ${formatK(priceRange.high)}` },
      ]
    : [];

  // The budget-fit step only appears for project types that have a typical
  // price range configured (see config file).
  const steps = [
    "project",
    "photos",
    "ownsHome",
    "timeline",
    ...(hasPriceRange ? ["budget"] : []),
    "decision",
    "zip",
    "contact",
  ];
  const currentKey = steps[step];
  const isLastStep = step === steps.length - 1;

  function goNext() {
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  function handlePhotoChange(e) {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS);
    setPhotos(files);
  }

  function canProceed() {
    switch (currentKey) {
      case "project":
        return !!projectType;
      case "photos":
        return description.trim().length > 0;
      case "ownsHome":
        return !!ownsHome;
      case "timeline":
        return !!timeline;
      case "budget":
        return !!budgetFit;
      case "decision":
        return !!decisionMaker;
      case "zip":
        return /^\d{5}$/.test(zip.trim());
      default:
        return true;
    }
  }

  const contactComplete = name.trim() && phone.trim() && email.trim();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("projectType", projectType);
      formData.set("description", description.trim());
      formData.set("ownsHome", ownsHome);
      formData.set("timeline", timeline);
      if (hasPriceRange) {
        formData.set("budgetFit", budgetFit);
        formData.set("budgetRangeLabel", budgetRangeLabel);
      }
      formData.set("decisionMaker", decisionMaker);
      formData.set("website", honeypot);
      formData.set("zip", zip.trim());
      formData.set("name", name.trim());
      formData.set("phone", phone.trim());
      formData.set("email", email.trim());
      photos.forEach((file) => formData.append("photos", file));

      const res = await fetch("/api/submit-lead", { method: "POST", body: formData });
      let data = {};
      try {
        data = await res.json();
      } catch {
        // Response wasn't JSON (e.g. a server crash page) — fall through to the generic error below.
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result && result.needsAdjustment) {
    return (
      <AdjustmentTool
        client={client}
        leadId={result.leadId}
        projectType={projectType}
        assumedOverBudgetGap={client.assumedOverBudgetGap}
        onComplete={(finalResult) => setResult(finalResult)}
      />
    );
  }

  if (result) {
    return <ResultScreen result={result} client={client} />;
  }

  return (
    <form className="form" onSubmit={(e) => e.preventDefault()}>
      {/* Spam trap: invisible to real visitors, but a bot that auto-fills every
          field will fill this in. The server silently ignores any submission
          where it's non-empty. */}
      <input
        type="text"
        name="website"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="honeypot"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <div className="progressTrack">
        <div className="progressFill" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>

      {currentKey === "project" && (
        <fieldset key={currentKey} className="stepContent">
          <legend>What type of project is this?</legend>
          <div className="optionGrid">
            {PROJECT_TYPES.map((opt) => (
              <button
                type="button"
                key={opt.value}
                className={`optionCard ${projectType === opt.value ? "selected" : ""}`}
                onClick={() => setProjectType(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {currentKey === "photos" && (
        <fieldset className="stepContent">
          <legend>What would you like done?</legend>
          <p className="hint">
            A few sentences is enough — this is required. Photos are optional but help{" "}
            {client.businessName} prepare for your consultation. Neither is kept after your brief is sent.
          </p>
          <textarea
            className="textInput textArea"
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, 500))}
            placeholder="e.g. We want to open up the layout and replace the cabinets and counters..."
            rows={4}
            maxLength={500}
          />
          <input type="file" accept="image/*" multiple onChange={handlePhotoChange} />
          {photos.length > 0 && (
            <div className="photoPreview">
              {photos.map((file, i) => (
                <span key={i} className="photoChip">
                  {file.name}
                </span>
              ))}
            </div>
          )}
        </fieldset>
      )}

      {currentKey === "ownsHome" && (
        <fieldset className="stepContent">
          <legend>Do you own the home?</legend>
          <div className="optionList">
            <button type="button" className={`optionRow ${ownsHome === "yes" ? "selected" : ""}`} onClick={() => setOwnsHome("yes")}>
              Yes
            </button>
            <button type="button" className={`optionRow ${ownsHome === "no" ? "selected" : ""}`} onClick={() => setOwnsHome("no")}>
              No
            </button>
          </div>
        </fieldset>
      )}

      {currentKey === "timeline" && (
        <fieldset className="stepContent">
          <legend>What&apos;s your timeline?</legend>
          <div className="optionList">
            {TIMELINE_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                className={`optionRow ${timeline === opt.value ? "selected" : ""}`}
                onClick={() => setTimeline(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {currentKey === "budget" && hasPriceRange && (
        <fieldset className="stepContent">
          <legend>
            {priceRange.label}s with {client.businessName} usually run {formatK(priceRange.low)}–{formatK(priceRange.high)}.
            What&apos;s your budget range?
          </legend>
          <div className="optionList">
            {budgetRanges.map((range) => (
              <button
                type="button"
                key={range.value}
                className={`optionRow ${budgetFit === range.value ? "selected" : ""}`}
                onClick={() => {
                  setBudgetFit(range.value);
                  setBudgetRangeLabel(range.label);
                }}
              >
                {range.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {currentKey === "decision" && (
        <fieldset className="stepContent">
          <legend>Who&apos;s involved in this decision?</legend>
          <div className="optionList">
            {DECISION_MAKER_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                className={`optionRow ${decisionMaker === opt.value ? "selected" : ""}`}
                onClick={() => setDecisionMaker(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {currentKey === "zip" && (
        <fieldset className="stepContent">
          <legend>What&apos;s your zip code?</legend>
          <input
            type="text"
            inputMode="numeric"
            maxLength={5}
            value={zip}
            onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))}
            placeholder="55441"
            className="textInput"
          />
        </fieldset>
      )}

      {currentKey === "contact" && (
        <fieldset className="stepContent">
          <legend>Last step — how should we reach you?</legend>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="textInput" />
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="textInput" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="textInput" />
        </fieldset>
      )}

      {error && <p className="errorText">{error}</p>}

      <div className="navRow">
        {step > 0 && (
          <button type="button" className="btnSecondary" onClick={goBack}>
            Back
          </button>
        )}
        {!isLastStep && (
          <button type="button" className="btnPrimary" disabled={!canProceed()} onClick={goNext}>
            Next
          </button>
        )}
        {isLastStep && (
          <button type="button" className="btnPrimary" disabled={submitting || !contactComplete} onClick={handleSubmit}>
            {submitting ? "Submitting..." : "Submit"}
          </button>
        )}
      </div>
    </form>
  );
}

function ResultScreen({ result, client }) {
  const isGoodLead = result.grade === "A" || result.grade === "B";
  return (
    <div className="resultScreen">
      {isGoodLead ? (
        <>
          <h2>Thanks! Let&apos;s get your consultation booked.</h2>
          <p>We&apos;d love to walk through your project in person.</p>
          <a className="btnPrimary" href={result.calendarLink} target="_blank" rel="noreferrer">
            Book your consultation
          </a>
        </>
      ) : (
        <>
          <h2>Thanks for sharing your project!</h2>
          <p>{result.planningGuideMessage}</p>
          {(client.costGuideUrl || client.planningChecklistUrl) && (
            <div className="guideLinks">
              {client.costGuideUrl && (
                <a href={client.costGuideUrl} target="_blank" rel="noreferrer" className="btnSecondary">
                  What this really costs
                </a>
              )}
              {client.planningChecklistUrl && (
                <a href={client.planningChecklistUrl} target="_blank" rel="noreferrer" className="btnSecondary">
                  Planning checklist
                </a>
              )}
            </div>
          )}
          {result.leadId && <NurtureOptIn leadId={result.leadId} />}
        </>
      )}
    </div>
  );
}

function NurtureOptIn({ leadId }) {
  const [emailOptin, setEmailOptin] = useState(false);
  const [smsOptin, setSmsOptin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await fetch("/api/set-nurture-optin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, emailOptin, smsOptin }),
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (saved) {
    return (
      <p className="hint">
        Great — we&apos;ll check in down the road. Every message includes an easy way to stop anytime.
      </p>
    );
  }

  return (
    <div className="nurtureBox">
      <p className="hint">Want us to check in when you&apos;re ready?</p>
      <label className="checkboxRow">
        <input type="checkbox" checked={emailOptin} onChange={(e) => setEmailOptin(e.target.checked)} /> Email me
      </label>
      <label className="checkboxRow">
        <input type="checkbox" checked={smsOptin} onChange={(e) => setSmsOptin(e.target.checked)} /> Text me
      </label>
      <button
        type="button"
        className="btnPrimary"
        disabled={saving || (!emailOptin && !smsOptin)}
        onClick={save}
      >
        {saving ? "Saving..." : "Keep me posted"}
      </button>
    </div>
  );
}
