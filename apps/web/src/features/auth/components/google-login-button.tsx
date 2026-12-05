"use client";

import { GOOGLE_LOGIN_ERRORS, type GoogleLoginError } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { googleLoginUrl } from "../api";
import { googleReturnPath } from "../auth-navigation";

const ERROR_MESSAGES: Record<GoogleLoginError, string> = {
  unavailable: "ยังไม่เปิดให้เข้าสู่ระบบด้วย Google ในขณะนี้",
  failed: "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  not_allowed: "บัญชีนี้เข้าสู่ระบบด้วย Google ไม่ได้ กรุณาใช้อีเมลและรหัสผ่าน",
};

/** Thai message for `/login?oauth_error=`; null when absent or unknown. */
export function googleLoginErrorMessage(value: string | null): string | null {
  const known = GOOGLE_LOGIN_ERRORS.find((e) => e === value);
  return known ? ERROR_MESSAGES[known] : null;
}

/** "or" divider + a full-width link that starts the Google flow, returning to `next` (or the page under the dialog). */
export function GoogleLoginButton({ next }: { next: string }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        หรือ
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button asChild variant="outline" className="w-full">
        <a href={googleLoginUrl(googleReturnPath(next))}>ดำเนินการต่อด้วย Google</a>
      </Button>
    </div>
  );
}
