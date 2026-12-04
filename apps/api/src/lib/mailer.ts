import { env } from "../env";

export type MailMessage = { to: string; subject: string; text: string };

/** Sends transactional email (`MAIL_PROVIDER`). `send` throws when the provider refuses: callers decide. */
export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

/**
 * Logs the email instead of sending it (local dev, tests). In production the body is left out, so one-time
 * links never land in server logs.
 */
export class ConsoleMailer implements Mailer {
  async send({ to, subject, text }: MailMessage): Promise<void> {
    if (env.NODE_ENV === "production") {
      console.warn(`[mail] no mail provider configured — dropped "${subject}"`);
      return;
    }
    console.info(`[mail] to: ${to}\n[mail] subject: ${subject}\n${text}`);
  }
}

type Fetch = (input: string, init: RequestInit) => Promise<Response>;

const RESEND_TIMEOUT_MS = 10_000;

/** Resend over its REST API (plain fetch — no SDK dependency). */
export class ResendMailer implements Mailer {
  constructor(
    private readonly config: { apiKey: string; from: string },
    private readonly fetchImpl: Fetch = fetch,
  ) {}

  async send({ to, subject, text }: MailMessage): Promise<void> {
    let res: Response;
    try {
      res = await this.fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${this.config.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: this.config.from, to: [to], subject, text }),
        signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
      });
    } catch (err) {
      throw new Error(`Resend send failed: ${err instanceof Error ? err.message : "network error"}`);
    }
    // The reason only: never the recipient or the body (it may hold a one-time link)
    if (!res.ok) throw new Error(`Resend send failed: HTTP ${res.status}`);
  }
}

let mailer: Mailer | undefined;

export function getMailer(): Mailer {
  mailer ??=
    env.MAIL_PROVIDER === "resend"
      ? new ResendMailer({ apiKey: env.RESEND_API_KEY ?? "", from: env.MAIL_FROM ?? "" })
      : new ConsoleMailer();
  return mailer;
}

/** Tests swap in a recorder. */
export function setMailer(next: Mailer): void {
  mailer = next;
}
