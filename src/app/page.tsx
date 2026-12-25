import Hero from "@/components/sections/hero/Hero";
import About from "@/components/sections/about/About";
import WhatIBuild from "@/components/sections/what-i-build/WhatIBuild";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({ path: "/" });

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <WhatIBuild />
    </>
  );
}
