"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@booking/ui/components/dialog";
import { cn } from "@booking/ui/lib/utils";
import { MODAL_SLIDE_UP } from "@/components/modal-motion";
import { AuthDialogContext, InAuthDialogContext, type AuthDialogApi, type AuthView } from "../auth-navigation";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";

/** `path` = the page it was opened on (with locale): navigating away (e.g. "Forgot password?") closes it. */
type DialogState = { view: AuthView; path: string; open: boolean };

/**
 * Login / register as a dialog over the current page; state only, the URL doesn't change.
 * Wraps the whole app, so it reads no URL data itself (that would block prerendering): the path is
 * taken from `window.location` when the dialog opens, and compared inside a Suspense boundary.
 */
export function AuthDialogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DialogState | null>(null);

  const api = useMemo<AuthDialogApi>(
    () => ({
      open: (view) => setState({ view, path: window.location.pathname, open: true }),
      // Keep the view while the close animation runs
      close: () => setState((s) => (s ? { ...s, open: false } : s)),
    }),
    [],
  );

  return (
    <AuthDialogContext.Provider value={api}>
      {children}
      {state && (
        <Suspense fallback={null}>
          <AuthDialog state={state} onClose={api.close} />
        </Suspense>
      )}
    </AuthDialogContext.Provider>
  );
}

/** window.location is percent-encoded; compare both sides decoded (e.g. a Thai path segment). */
function decodePath(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

function AuthDialog({ state, onClose }: { state: DialogState; onClose: () => void }) {
  const t = useTranslations("auth");
  const pathname = usePathname();
  const samePage = decodePath(state.path) === decodePath(pathname);
  const open = state.open && samePage;

  // Left the page (a link inside the dialog, back/forward): close for good, so coming back doesn't reopen it
  useEffect(() => {
    if (state.open && !samePage) onClose();
  }, [state.open, samePage, onClose]);

  const { view } = state;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className={cn("max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md", MODAL_SLIDE_UP)}>
        <DialogHeader>
          <DialogTitle className="text-xl">{t(`${view}.title`)}</DialogTitle>
          <DialogDescription>{t(`${view}.description`)}</DialogDescription>
        </DialogHeader>
        <InAuthDialogContext.Provider value>
          {/* useSearchParams inside the forms */}
          <Suspense>{view === "login" ? <LoginForm key="login" /> : <RegisterForm key="register" />}</Suspense>
        </InAuthDialogContext.Provider>
      </DialogContent>
    </Dialog>
  );
}
