// Database Webhook receiver. Configure WEBHOOK_SECRET and Telegram secrets server-side.
// Deploy with --no-verify-jwt; this function authenticates the webhook itself.
Deno.serve(async (req: Request) => {
  if (req.method !== "POST")
    return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (!secret || req.headers.get("Authorization") !== "Bearer " + secret)
    return new Response("Unauthorized", { status: 401 });
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const chat = Deno.env.get("TELEGRAM_CHAT_ID");
  if (!token || !chat)
    return new Response("Notification not configured", { status: 503 });
  const raw = await req.text();
  if (raw.length > 2 * 1024 * 1024)
    return new Response("Payload too large", { status: 413 });
  let event: {
    type?: string;
    schema?: string;
    table?: string;
    record?: Record<string, unknown>;
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  if (
    event.type !== "INSERT" ||
    event.schema !== "public" ||
    !["orders", "pcb_requests"].includes(event.table || "")
  )
    return new Response("Ignored");
  const code = String(event.record?.order_code || "");
  if (!/^(TLK|PCB)-[0-9]{4}-[A-Z0-9]{6,12}$/.test(code))
    return new Response("Invalid order", { status: 400 });
  // Deliberately exclude names, phone numbers, addresses and designs.
  const text =
    "Đơn mới: " +
    code +
    "\n" +
    (event.table === "orders" ? "Linh kiện điện tử" : "Yêu cầu PCB / PCBA") +
    "\nMở cổng quản trị để xử lý.";
  try {
    const result = await fetch(
      "https://api.telegram.org/bot" + token + "/sendMessage",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chat,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    // Do not log the request URL, bot token or webhook payload.
    return new Response(result.ok ? "Sent" : "Delivery failed", {
      status: result.ok ? 200 : 502,
    });
  } catch {
    return new Response("Delivery failed", { status: 502 });
  }
});
