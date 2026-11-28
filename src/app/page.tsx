import { FeaturesSection } from "@/components/landing/features-section";
import { HeroSection } from "@/components/landing/hero-section";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { LevelsSection } from "@/components/landing/levels-section";
import { SubjectsStrip } from "@/components/landing/subjects-strip";
import { WorkflowSection } from "@/components/landing/workflow-section";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <LandingHeader />
      <main>
        <HeroSection />
        <WorkflowSection />
        <LevelsSection />
        <FeaturesSection />
        <SubjectsStrip />
      </main>
      <LandingFooter />
    </div>
  );
}
