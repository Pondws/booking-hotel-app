"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play } from "lucide-react";

type Props = { src: string };

/**
 * Muted, looping background video for the home hero. It autoplays for everyone (product decision, reduced
 * motion included), so it carries a visible pause / play toggle: moving content longer than 5 s must be
 * stoppable (WCAG 2.2.2). The section's navy fill shows while it loads or if the file is missing.
 */
export function HeroVideo({ src }: Props) {
  const t = useTranslations("home");
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  return (
    <>
      <video
        ref={ref}
        aria-hidden
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        className="absolute inset-0 -z-20 size-full object-cover"
      >
        <source src={src} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={paused}
        aria-label={paused ? t("videoPlay") : t("videoPause")}
        className="glass absolute right-4 bottom-4 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/40 text-foreground outline-none transition-colors duration-200 hover:bg-card focus-visible:ring-[3px] focus-visible:ring-primary-foreground/70"
      >
        {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
      </button>
    </>
  );
}
