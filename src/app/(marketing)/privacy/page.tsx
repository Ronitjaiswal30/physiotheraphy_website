import { LegalPage } from "@/components/content/LegalPage";
import { SITE } from "@/content/site";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Privacy", description: "How CORE handles the information you share when booking.", path: "/privacy", noindex: true });

/** Describes ONLY what this website does today. The full policy (grievance contact, retention) is pending (C-LG-6, C-LG-8, C-LG-9). */
export default function PrivacyPage() {
  return (
    <LegalPage path="/privacy" title="Privacy">
      <p>This summary describes how this website handles your information today. {SITE.name}&apos;s full privacy policy will be published here.</p>
      <h2>What we collect when you book or request a call-back</h2>
      <ul>
        <li>Contact details: your name, mobile number and, optionally, email.</li>
        <li>Booking details: the service, date and time, and — for home visits — your address and PIN code.</li>
        <li>The area of rehabilitation you choose, and any notes you choose to add.</li>
      </ul>
      <h2>Why</h2>
      <p>Only to arrange and deliver your physiotherapy and to contact you about it. You confirm your consent when you submit a booking or request.</p>
      <h2>How it is protected</h2>
      <ul>
        <li>Any notes you add are encrypted before they are stored, and are visible only to authorised CORE staff.</li>
        <li>Payment card and UPI details are entered with the payment provider, not on this website; CORE does not store them.</li>
        <li>Your booking progress is kept in your own browser&apos;s session storage until you finish, so a refresh doesn&apos;t lose it. Notes are never stored there.</li>
      </ul>
    </LegalPage>
  );
}
