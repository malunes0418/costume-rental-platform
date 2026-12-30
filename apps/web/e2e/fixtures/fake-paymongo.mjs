// A small local stand-in for PayMongo, for tests and offline development only.
// Point the API at it with PAYMONGO_BASE_URL=http://localhost:4010 and any PAYMONGO_SECRET_KEY.
// POST /_test/next-refund {"mode":"pending"|"succeeded"|"refuse"|"timeout"} changes how the next refund behaves.
import http from "node:http";

const port = Number(process.env.FAKE_PAYMONGO_PORT || 4010);
const sessions = new Map();
const payments = new Map();
const refunds = new Map();
let nextRefund = "succeeded";
let ids = 0;
const newId = (prefix) => `${prefix}_fake${Date.now().toString(36)}${++ids}`;

const sessionView = (session) => ({ data: { id: session.id, attributes: session } });
const refundView = (refund) => ({ id: refund.id, attributes: refund });
const fail = (status, detail) => ({ status, body: { errors: [{ code: "fake", detail }] } });

function payPage(session) {
  const lines = session.line_items
    .map((line) => `<li>${line.name.replace(/</g, "&lt;")}: ${(line.amount / 100).toFixed(2)}</li>`)
    .join("");
  return `<!doctype html><title>Test payment</title><h1>Test payment page</h1><ul>${lines}</ul>
<form method="post"><button name="result" value="pay">Pay</button><button name="result" value="cancel">Cancel</button></form>`;
}

function handle(method, path, body) {
  const [, version, resource, id, action] = path.split("/");
  if (path === "/_test/next-refund") {
    nextRefund = body.mode;
    return { status: 200, body: {} };
  }
  if (version === "_test" && resource === "refunds") {
    if (method === "POST") refunds.get(id).status = body.status;
    return { status: 200, body: [...refunds.values()] };
  }
  const attributes = body?.data?.attributes ?? {};
  if (resource === "checkout_sessions" && method === "POST" && !id) {
    const session = { ...attributes, id: newId("cs"), status: "active", payments: [] };
    session.checkout_url = `http://localhost:${port}/pay/${session.id}`;
    sessions.set(session.id, session);
    return { status: 200, body: sessionView(session) };
  }
  if (resource === "checkout_sessions") {
    const session = sessions.get(id);
    if (!session) return fail(404, "No such checkout session");
    if (action === "expire") {
      if (session.payments.length) return fail(400, "The checkout session is already paid");
      session.status = "expired";
    }
    return { status: 200, body: sessionView(session) };
  }
  if (resource === "payments") {
    const payment = payments.get(id);
    if (!payment) return fail(404, "No such payment");
    const own = [...refunds.values()].filter((refund) => refund.payment_id === id).map(refundView);
    return { status: 200, body: { data: { id, attributes: { ...payment.attributes, refunds: own } } } };
  }
  if (resource === "refunds" && method === "POST") {
    const mode = nextRefund;
    nextRefund = "succeeded";
    const payment = payments.get(attributes.payment_id);
    if (!payment) return fail(404, "No such payment");
    if (mode === "refuse") return fail(400, "This payment method cannot be refunded");
    const before = [...refunds.values()].filter((refund) => refund.payment_id === attributes.payment_id);
    const total = before.reduce((sum, refund) => sum + refund.amount, attributes.amount);
    if (total > payment.attributes.amount) return fail(400, "The refund is more than the payment");
    const refund = { ...attributes, id: newId("ref"), status: mode === "pending" ? "pending" : "succeeded" };
    refunds.set(refund.id, refund);
    return mode === "timeout" ? null : { status: 200, body: { data: refundView(refund) } };
  }
  if (resource === "refunds") {
    const refund = refunds.get(id);
    return refund ? { status: 200, body: { data: refundView(refund) } } : fail(404, "No such refund");
  }
  if (resource === "webhooks") return { status: 200, body: { data: [] } };
  return fail(404, "Unknown address");
}

http
  .createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const { pathname } = new URL(req.url, "http://localhost");

    if (pathname.startsWith("/pay/")) {
      const session = sessions.get(pathname.slice(5));
      if (!session) return void res.writeHead(404).end("No such page");
      if (req.method === "GET") return void res.writeHead(200, { "content-type": "text/html" }).end(payPage(session));
      const paid = new URLSearchParams(raw).get("result") === "pay" && session.status === "active";
      if (paid && !session.payments.length) {
        const amount = session.line_items.reduce((sum, line) => sum + line.amount * line.quantity, 0);
        const payment = { id: newId("pay"), attributes: { amount, currency: "PHP", status: "paid" } };
        payments.set(payment.id, payment);
        session.payments.push(payment);
      }
      return void res.writeHead(303, { location: paid ? session.success_url : session.cancel_url }).end();
    }

    const answer = handle(req.method, pathname, raw ? JSON.parse(raw) : {});
    if (!answer) return void req.socket.destroy();
    res.writeHead(answer.status, { "content-type": "application/json" }).end(JSON.stringify(answer.body));
  })
  .listen(port, () => console.log(`Fake PayMongo on http://localhost:${port}`));
