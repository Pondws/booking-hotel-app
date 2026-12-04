import axios, { type AxiosRequestConfig } from "axios";
import { z } from "zod";
import { apiErrorSchema, dataEnvelope } from "@booking/shared";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const instance = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 10_000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

/** A file request's error body arrives as a Blob: read it back into the JSON error envelope. */
async function errorBody(data: unknown): Promise<unknown> {
  if (!(data instanceof Blob)) return data;
  try {
    return JSON.parse(await data.text());
  } catch {
    return null;
  }
}

instance.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error)) throw error;
  const res = error.response;
  if (!res) throw new ApiError(0, "NETWORK_ERROR", "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
  const parsed = apiErrorSchema.safeParse(await errorBody(res.data));
  if (parsed.success) {
    const { code, message, details } = parsed.data.error;
    throw new ApiError(res.status, code, message, details);
  }
  throw new ApiError(res.status, "INTERNAL", `คำขอล้มเหลว (สถานะ ${res.status})`);
});

function unexpectedResponse(status: number, error: z.ZodError): ApiError {
  return new ApiError(status, "INTERNAL", "ได้รับข้อมูลจากเซิร์ฟเวอร์ไม่ถูกต้อง", z.flattenError(error));
}

/** Sends the request and validates the `{ data }` envelope with a zod schema. */
export async function request<S extends z.ZodType>(
  schema: S,
  config: AxiosRequestConfig,
): Promise<z.output<S>> {
  const res = await instance.request(config);
  // Unwrap the shared envelope first, then validate the payload (keeps z.output<S> inference intact).
  const envelope = dataEnvelope(z.unknown()).safeParse(res.data);
  if (!envelope.success) throw unexpectedResponse(res.status, envelope.error);
  const payload = schema.safeParse(envelope.data.data);
  if (!payload.success) throw unexpectedResponse(res.status, payload.error);
  return payload.data;
}

/** For file downloads (no `{ data }` envelope): the body as a Blob, bytes untouched (keeps a CSV's BOM). */
export async function requestFile(config: AxiosRequestConfig): Promise<Blob> {
  const res = await instance.request<Blob>({ ...config, responseType: "blob", headers: { Accept: "*/*" } });
  return res.data;
}

/** For endpoints that reply 204 with no body (e.g. logout). */
export async function requestNoContent(config: AxiosRequestConfig): Promise<void> {
  await instance.request(config);
}
