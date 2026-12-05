/**
 * Customer modals rise into place on open and sink back on close (on top of the shared fade + zoom).
 * Add to DialogContent / AlertDialogContent className; not for the full-screen photo lightbox.
 */
export const MODAL_SLIDE_UP =
  "duration-300 data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:slide-out-to-bottom-8";
