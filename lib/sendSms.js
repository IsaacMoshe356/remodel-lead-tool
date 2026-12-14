// Server-only: sends a text via Twilio's plain REST API (no SDK needed).
//
// Until TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER are set
// in .env.local, this quietly does nothing instead of throwing — so the
// rest of the app works fine before Twilio is wired up, and texting turns
// on the moment those env vars exist, with no code changes needed.

export async function sendSms({ to, body }) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    console.log(`[sms skipped — Twilio not configured yet] would have texted ${to}: ${body}`);
    return;
  }

  const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ To: to, From: fromNumber, Body: body }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Twilio send failed (${response.status}): ${errorText}`);
  }
}
