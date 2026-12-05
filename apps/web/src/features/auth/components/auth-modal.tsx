"use client";

import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@booking/ui/components/dialog";
import { cn } from "@booking/ui/lib/utils";
import { MODAL_SLIDE_UP } from "@/components/modal-motion";
import { InAuthModalContext, useCloseAuthModal } from "../auth-navigation";

type Props = { title: string; description: string; children: ReactNode };

/** Login / register over the current page (app/@modal); closing goes back to that page. */
export function AuthModal({ title, description, children }: Props) {
  const close = useCloseAuthModal();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className={cn("max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md", MODAL_SLIDE_UP)}>
        <DialogHeader>
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <InAuthModalContext.Provider value>{children}</InAuthModalContext.Provider>
      </DialogContent>
    </Dialog>
  );
}
