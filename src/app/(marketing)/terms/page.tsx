import { LegalPage } from "@/components/content/LegalPage";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Terms", description: "Terms of use for this website and CORE's booking service.", path: "/terms", noindex: true });

export default function TermsPage() {
  return (
    <LegalPage path="/terms" title="Terms">
      <p>CORE&apos;s terms of service are being finalised and will be published here before online payment opens to patients.</p>
      <p>Information on this website is general and is not medical advice — see the medical disclaimer.</p>
    </LegalPage>
  );
}
