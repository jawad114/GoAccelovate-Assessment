import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { findFeaturedSurveyId } from "@/lib/survey/survey-query";

/** Every public page reads live data (the featured survey, the directory), so none is prerendered at build time. */
export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const surveyId = await findFeaturedSurveyId();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <SiteHeader surveyId={surveyId} actions={<InstallAppButton />} />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter surveyId={surveyId} />
      <PostHogProvider />
      <ServiceWorkerRegistration />
    </>
  );
}
