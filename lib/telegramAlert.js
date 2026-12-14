/**
 * Instant phone alert for a new estimate request, sent through a Telegram bot.
 *
 * Optional and best-effort: when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not
 * set it does nothing, and a Telegram outage never blocks the email or the
 * customer's success page. Plain text (no parse_mode), so customer-typed text
 * cannot break the formatting.
 */
export function buildTelegramAlertText({ first, last, phone, email, service, message }) {
  const lines = [
    "New estimate request",
    "",
    `${first} ${last}`.trim(),
    `Phone: ${phone}`,
    `Service: ${service}`
  ];
  if (email) lines.push(`Email: ${email}`);
  if (message) lines.push("", message.slice(0, 1500));
  return lines.join("\n");
}

export async function sendTelegramAlert(lead) {
  const token = process.env.TELEGRAM_BOT_TOKEN || "";
  const chatId = process.env.TELEGRAM_CHAT_ID || "";
  if (!token || !chatId) return;

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: buildTelegramAlertText(lead),
        disable_web_page_preview: true
      }),
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) {
      console.error(`Telegram alert failed: HTTP ${response.status}`);
    }
  } catch (error) {
    console.error("Telegram alert failed:", error?.name || error);
  }
}
