"use client";

import { Badge } from "@booking/ui/components/badge";
import { useHealth } from "../hooks";

export function ApiStatus() {
  const { data, isPending, isError } = useHealth();
  if (isPending) return <Badge variant="warning">กำลังตรวจสอบ API…</Badge>;
  if (isError) return <Badge variant="danger">API ออฟไลน์</Badge>;
  return <Badge variant={data.db ? "success" : "danger"}>{data.db ? "API + DB ออนไลน์" : "DB ออฟไลน์"}</Badge>;
}
