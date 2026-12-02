"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

// Deliberately a module variable and NOT sessionStorage. The intro should
// play on every real visit — a fresh load, a refresh, a new tab — and only be
// skipped when you come back from the tour, which is a client-side navigation
// that never re-runs this module. sessionStorage outlives the page load, so it
// made the intro play once per tab and then never again, which looks exactly
// like the loader being broken.
//
// Set when the intro *finishes*, not when it starts: React's dev-mode double
// mount would otherwise flip it on the first pass and make the second pass
// skip, so the intro would never play while you're working on it.
let introPlayed = false;

// The brand film, played as the preloader. Portrait 1080 x 1920 on a flat
// cream ground.
const VIDEO_SRC = "/video/End%20slide.mp4";
// The film's ground colour, sampled from its frames. The letterbox around it
// is painted the same so the edges of the video never show on any screen, and
// the screen is already this colour while the first frames download.
const VIDEO_GROUND = "#fef6e9";
// If the film hasn't started by now (a slow network, a browser refusing to
// play it), stop waiting and go straight to the hero.
const START_TIMEOUT_MS = 8000;
// Once it is playing, a stall can't hold the page longer than this. The film
// is 9.75s, so this only cuts in if playback gets stuck partway.
const PLAY_TIMEOUT_MS = 14000;

export default function IntroLoader({ onFinish }) {
  const rootRef = useRef(null);
  const videoRef = useRef(null);

  // Held in a ref so the intro effect below can stay on an empty dependency
  // list. The parent re-renders the moment we call this, and if the callback
  // were a dependency that re-render would restart the whole intro.
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    // Returning from the tour. This runs while the transition panel still
    // covers the screen, so dropping the loader outright is never seen.
    if (introPlayed) {
      gsap.set(rootRef.current, { display: "none" });
      onFinishRef.current();
      return;
    }

    const ctx = gsap.context((self, contextSafe) => {
      // Held as locals, not read as refs.current inside the callbacks below:
      // React detaches refs before it runs effect cleanups.
      const root = rootRef.current;
      const video = videoRef.current;

      let finished = false;
      let timeout = 0;

      // The film is over (or isn't coming): start the hero's own reveal and
      // dissolve the film over it, so the copy is already arriving as this
      // layer fades.
      const finish = contextSafe(() => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);

        onFinishRef.current();
        gsap.to(root, {
          autoAlpha: 0,
          duration: 0.8,
          ease: "power2.inOut",
          onComplete: () => {
            introPlayed = true;
            video.pause();
            gsap.set(root, { display: "none" });
          },
        });
      });

      const onPlaying = () => {
        window.clearTimeout(timeout);
        timeout = window.setTimeout(finish, PLAY_TIMEOUT_MS);
      };

      video.addEventListener("playing", onPlaying, { once: true });
      video.addEventListener("ended", finish);
      video.addEventListener("error", finish);
      timeout = window.setTimeout(finish, START_TIMEOUT_MS);

      // Muted because browsers only autoplay video without sound; playsInline
      // keeps iOS from taking it full-screen in its own player.
      video.muted = true;
      video.currentTime = 0;
      const playing = video.play();
      // Refused outright (autoplay blocked, unsupported file): skip it rather
      // than sit on a blank cream screen until the timeout.
      if (playing) playing.catch(finish);

      // Run by ctx.revert(): an unmount mid-film must not leave the video
      // playing or a stale listener able to start the reveal later.
      return () => {
        window.clearTimeout(timeout);
        video.removeEventListener("playing", onPlaying);
        video.removeEventListener("ended", finish);
        video.removeEventListener("error", finish);
        video.pause();
      };
    }, rootRef);

    return () => ctx.revert();
  }, []);

  // pointer-events-none on the root: it's purely a visual layer, and without
  // it the loader would still be swallowing clicks on the hero underneath
  // during its fade out.
  //
  // object-contain on a ground of the film's own colour: the whole frame
  // always shows — its line of type runs nearly edge to edge, so cropping
  // would cut words off.
  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed inset-0 z-70 overflow-hidden"
      style={{ backgroundColor: VIDEO_GROUND }}
    >
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="h-full w-full object-contain"
      />
    </div>
  );
}
