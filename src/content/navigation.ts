import { DOMAINS } from "./domains";
import { SERVICES } from "./services";

/** Public navigation — one source for header, mobile menu and footer. Routes are canonical (TECHNICAL_ARCHITECTURE §4.1). */
export interface NavItem {
  href: string;
  label: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/conditions", label: "Conditions" },
  { href: SERVICES.HOME.path, label: "Home physiotherapy" },
  { href: SERVICES.ONLINE.path, label: "Online consultation" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export const BOOK_CTA: NavItem = { href: "/book", label: "Book Consultation" };

export const FOOTER_NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Rehabilitation",
    items: DOMAINS.map((d) => ({ href: `/rehabilitation/${d.slug}`, label: d.name })),
  },
  {
    title: "Services",
    items: [
      { href: SERVICES.HOME.path, label: SERVICES.HOME.name },
      { href: SERVICES.ONLINE.path, label: SERVICES.ONLINE.name },
      { href: "/pricing", label: "Pricing" },
      { href: "/book", label: "Book" },
    ],
  },
  {
    title: "CORE",
    items: [
      { href: "/about", label: "About" },
      { href: "/conditions", label: "Conditions" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    items: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/cancellation-refund", label: "Cancellation & refund" },
      { href: "/medical-disclaimer", label: "Medical disclaimer" },
    ],
  },
];
