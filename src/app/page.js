"use client";

import { useCallback, useState } from "react";
import IntroLoader from "@/components/intro/IntroLoader";
import Hero from "@/components/home/Hero";

export default function HomePage() {
  const [introDone, setIntroDone] = useState(false);

  const handleIntroFinish = useCallback(() => setIntroDone(true), []);

  return (
    <>
      {/* The hero renders underneath from the start, so it is already laid
          out when the intro video fades away over it. */}
      <Hero revealed={introDone} />
      <IntroLoader onFinish={handleIntroFinish} />
    </>
  );
}
