import React from "react";
import { LandingLayout } from "@/components/layout/LandingLayout";
import {
  Hero,
  ValueProps,
  HowItWorks,
  Features,
  ProductShowcase,
  WhyResearchMind,
  CTA,
  Footer,
} from "../../components/landing";

export function LandingPage() {
  const scrollToFeatures = () => {
    const element = document.getElementById("features");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <LandingLayout>
      <Hero onScrollToFeatures={scrollToFeatures} />
      <ValueProps />
      <HowItWorks />
      <Features />
      <ProductShowcase />
      <WhyResearchMind />
      <CTA />
      <Footer />
    </LandingLayout>
  );
}

