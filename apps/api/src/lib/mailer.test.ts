import assert from "node:assert/strict";
import { test } from "node:test";
import { ResendMailer } from "./mailer";

// Offline: a fake fetch records the request instead of calling Resend.
type Call = { url: string; init: RequestInit };

function mailerWith(respond: () => Promise<Response>) {
  const calls: Call[] = [];
  const mailer = new ResendMailer({ apiKey: "re_test", from: "Booking Hotel <noreply@example.com>" }, async (url, init) => {
    calls.push({ url, init });
    return respond();
  });
  return { mailer, calls };
}

test("resend send posts the message with the API key", async () => {
  const { mailer, calls } = mailerWith(async () => new Response('{"id":"e1"}', { status: 200 }));
  await mailer.send({ to: "guest@test.local", subject: "ยืนยันการจอง", text: "สวัสดี" });

  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, "https://api.resend.com/emails");
  assert.equal(calls[0]?.init.method, "POST");
  const headers = new Headers(calls[0]?.init.headers);
  assert.equal(headers.get("authorization"), "Bearer re_test");
  assert.equal(headers.get("content-type"), "application/json");
  assert.deepEqual(JSON.parse(String(calls[0]?.init.body)), {
    from: "Booking Hotel <noreply@example.com>",
    to: ["guest@test.local"],
    subject: "ยืนยันการจอง",
    text: "สวัสดี",
  });
});

test("resend send throws with the reason only on an error status or a network failure", async () => {
  for (const [respond, reason] of [
    [async () => new Response('{"message":"invalid from"}', { status: 422 }), /Resend send failed: HTTP 422$/],
    [async () => Promise.reject(new TypeError("fetch failed")), /Resend send failed: fetch failed$/],
  ] as const) {
    const { mailer } = mailerWith(respond);
    await assert.rejects(mailer.send({ to: "guest@test.local", subject: "s", text: "secret link" }), reason);
  }
});
