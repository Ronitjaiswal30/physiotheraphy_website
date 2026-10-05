import { LegalPage } from "@/components/content/LegalPage";
import { SITE } from "@/content/site";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Medical disclaimer", description: "Important information about the health content on this website.", path: "/medical-disclaimer", noindex: true });

export default function MedicalDisclaimerPage() {
  return (
    <LegalPage path="/medical-disclaimer" title="Medical disclaimer">
      <p>
        Information on this website is general information about {SITE.name}&apos;s physiotherapy and rehabilitation services. It is not a
        diagnosis and is not a substitute for advice from a doctor or other qualified health professional about your own situation.
      </p>
      <p>
        The condition finder and condition pages help you explore related rehabilitation services. They do not assess or diagnose you. A
        physiotherapist always begins with an assessment.
      </p>
      <h2>Emergencies</h2>
      <p>
        {SITE.name} is not an emergency service. In a medical emergency call {SITE.emergencyNumber} or go to the nearest emergency department.
      </p>
    </LegalPage>
  );
}
