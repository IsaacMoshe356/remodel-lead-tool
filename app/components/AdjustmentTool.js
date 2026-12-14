"use client";

import { useState } from "react";

// Shown to a B-lead whose only issue was budget. Lets them drag 2-3
// "swap this for that" sliders to see what would bring their project into
// the contractor's typical range — nothing here is sent to the contractor
// until they either confirm changes or choose to keep their original plan
// (see app/api/adjust-lead/route.js).
export default function AdjustmentTool({ client, leadId, projectType, assumedOverBudgetGap, onComplete }) {
  const swapOptions = client.budgetSwapOptions?.[projectType] || [];
  const [values, setValues] = useState(() => Object.fromEntries(swapOptions.map((opt) => [opt.id, 0])));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const total = Object.values(values).reduce((sum, v) => sum + v, 0);
  const qualifies = total >= assumedOverBudgetGap;

  function setValue(id, amount) {
    setValues((prev) => ({ ...prev, [id]: amount }));
  }

  async function submit(action) {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/adjust-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, selectedSavings: values, action }),
      });
      let data = {};
      try {
        data = await res.json();
      } catch {
        // non-JSON response — handled by the generic error below
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      onComplete(data);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="form">
      <h2 className="adjustHeading">Let&apos;s see what fits</h2>
      <p className="hint">
        A few common trade-offs and roughly what they typically save. Move the sliders to see what would bring
        your project into our usual range — no pressure, totally up to you.
      </p>

      <div className="sliderList">
        {swapOptions.map((opt) => (
          <div key={opt.id} className="sliderRow">
            <div className="sliderLabel">
              <span>{opt.label}</span>
              <span className="sliderValue">-${values[opt.id].toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={0}
              max={opt.maxSavings}
              step={100}
              value={values[opt.id]}
              onChange={(e) => setValue(opt.id, Number(e.target.value))}
              className="slider"
            />
            <div className="sliderRange">
              <span>$0</span>
              <span>
                up to ${opt.minSavings.toLocaleString()}-${opt.maxSavings.toLocaleString()} typical
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className={`savingsSummary ${qualifies ? "qualifies" : ""}`}>
        Estimated savings so far: <strong>${total.toLocaleString()}</strong>
        {qualifies ? " — that fits our typical range!" : ""}
      </div>

      {error && <p className="errorText">{error}</p>}

      <div className="navRow">
        <button type="button" className="btnSecondary" disabled={submitting} onClick={() => submit("keep-original")}>
          Keep my original plan
        </button>
        <button type="button" className="btnPrimary" disabled={submitting || !qualifies} onClick={() => submit("confirm")}>
          {submitting ? "Submitting..." : "Lock in these changes"}
        </button>
      </div>
    </div>
  );
}
