/**
 * General FAQs — only questions answerable from CONFIRMED information.
 * Prices are never typed here: `{price:ONLINE}` / `{price:HOME}` tokens are
 * rendered from the pricing source. Questions that depend on unconfirmed policy
 * (cancellation, payment methods, session length, referrals) are listed in
 * FAQ_PENDING and are not published.
 */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ: FaqItem[] = [
  {
    id: "online-cost",
    question: "How much does an online consultation cost?",
    answer: "An online consultation costs {price:ONLINE}.",
  },
  {
    id: "home-cost",
    question: "How much does home physiotherapy cost?",
    answer:
      "Home physiotherapy starts {price:HOME} per session. The exact price depends on your needs, so the CORE team confirms it with you before your first visit.",
  },
  {
    id: "conditions",
    question: "Which conditions do you help with?",
    answer:
      "CORE provides orthopedic, neurological, and respiratory & cardiopulmonary rehabilitation. Use the condition finder or the full list of conditions to see what's included.",
  },
  {
    id: "area",
    question: "Do you visit my area?",
    answer:
      "When you book a home visit, enter your PIN code and you'll see straight away whether CORE visits your area. If not yet, you can leave your details for a call-back.",
  },
  {
    id: "family",
    question: "Can I book for a parent or family member?",
    answer: "Yes. Choose “A family member” when you book, and confirm you have their permission to share their details.",
  },
  {
    id: "unsure",
    question: "I'm not sure what I need. Where should I start?",
    answer: "An online consultation ({price:ONLINE}) is a simple first step — a physiotherapist can talk through your situation with you.",
  },
  {
    id: "emergency",
    question: "Is CORE an emergency service?",
    answer: "No. In a medical emergency, call 112 or go to the nearest emergency department.",
  },
];

/** Not published until CORE answers (CONTENT_REQUIREMENTS §8). */
export const FAQ_PENDING = ["C-FQ-5 sessions needed", "C-FQ-6 cancellation", "C-FQ-7 payment methods", "C-FQ-8 referral", "C-FQ-9 physiotherapist gender"];
