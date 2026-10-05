import { LegalPage } from "@/components/content/LegalPage";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Cancellation & refunds", description: "CORE's cancellation and refund policy.", path: "/cancellation-refund", noindex: true });

/** Policy not yet defined by CORE (BUSINESS_RULES P-4) — nothing is invented here. */
export default function CancellationRefundPage() {
  return (
    <LegalPage path="/cancellation-refund" title="Cancellation & refunds">
      <p>CORE&apos;s cancellation and refund policy is being finalised and will be published here before online payment opens to patients.</p>
      <p>If you need to change or cancel an arrangement in the meantime, please contact the CORE team using the details on the contact page.</p>
    </LegalPage>
  );
}
