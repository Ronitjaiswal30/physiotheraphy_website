import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { CONDITIONS } from "@/content/conditions";
import { SERVICES } from "@/content/services";
import { SITE } from "@/content/site";
import {
  breadcrumbSchema,
  conditionPageSchema,
  faqSchema,
  organizationSchema,
  personSchema,
  serviceSchema,
  websiteSchema,
} from "@/lib/seo/schema";

const BASE = "https://core.example";

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) sourceFiles(full, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

describe("structured data (schema.org)", () => {
  it("never uses the Physician type or rating/review markup anywhere in src/", () => {
    for (const file of sourceFiles(path.resolve("src"))) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/["']Physician["']/);
      expect(text, file).not.toMatch(/["'](AggregateRating|Review)["']/);
    }
  });

  it("describes CORE as Physiotherapy with verified facts only", () => {
    const org = organizationSchema(SITE, BASE);
    expect(org).toMatchObject({ "@type": "Physiotherapy", "@id": `${BASE}/#organization`, name: SITE.name, url: BASE });
    // Contact details are null today, so none may be emitted.
    for (const key of ["telephone", "email", "address", "openingHours", "areaServed"]) expect(org).not.toHaveProperty(key);
  });

  it("adds MedicalClinic and contact details only when CORE supplies a clinic address", () => {
    const org = organizationSchema({ ...SITE, address: "Clinic address", phone: "+91 00000 00000" }, BASE);
    expect(org["@type"]).toEqual(["Physiotherapy", "MedicalClinic"]);
    expect(org).toMatchObject({ address: "Clinic address", telephone: "+91 00000 00000" });
  });

  it("links the website to the organisation", () => {
    expect(websiteSchema(SITE, BASE)).toMatchObject({ "@type": "WebSite", url: BASE, publisher: { "@id": `${BASE}/#organization` } });
  });

  it("emits a service Offer only for an ACTIVE price", () => {
    const withoutPrice = serviceSchema(SERVICES.ONLINE, null, BASE);
    expect(withoutPrice).toMatchObject({ "@type": "Service", serviceType: "PhysicalTherapy", provider: { "@id": `${BASE}/#organization` } });
    expect(withoutPrice).not.toHaveProperty("offers");

    const withPrice = serviceSchema(SERVICES.ONLINE, { amountPaise: 12_345 }, BASE);
    expect(withPrice.offers).toMatchObject({ "@type": "Offer", price: "123.45", priceCurrency: "INR", url: `${BASE}/book?service=online` });
  });

  it("gives unpublished condition pages no medical markup", () => {
    for (const c of CONDITIONS) expect(conditionPageSchema(c, null, BASE)).toBeNull();
    const published = conditionPageSchema({ slug: "knee-pain", name: "Knee pain", published: true }, { reviewer: "Reviewer", lastReviewed: "2026-01-01" }, BASE);
    expect(published).toMatchObject({
      "@type": "MedicalWebPage",
      about: { "@type": "MedicalCondition", name: "Knee pain" },
      lastReviewed: "2026-01-01",
      reviewedBy: { "@type": "Person", name: "Reviewer" },
    });
  });

  it("builds breadcrumbs, FAQ and Person markup", () => {
    const crumbs = breadcrumbSchema([{ href: "/", label: "Home" }, { href: "/faq", label: "FAQ" }], BASE);
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE}/` },
      { "@type": "ListItem", position: 2, name: "FAQ", item: `${BASE}/faq` },
    ]);
    expect(faqSchema([{ question: "Q?", answer: "A." }]).mainEntity).toEqual([{ "@type": "Question", name: "Q?", acceptedAnswer: { "@type": "Answer", text: "A." } }]);
    const person = personSchema({ name: "A Physio", qualifications: "BPT", registration: "Council 123", specialties: ["neurological"] }, BASE);
    expect(person).toMatchObject({ "@type": "Person", jobTitle: "Physiotherapist", knowsAbout: ["Neurological Rehabilitation"] });
    expect(person.hasCredential).toHaveLength(2);
  });
});

describe("crawl hygiene", () => {
  it("robots excludes admin, booking status, API and the unreleased /join", () => {
    const rules = robots().rules;
    const disallow = (Array.isArray(rules) ? rules[0] : rules).disallow;
    expect(disallow).toEqual(expect.arrayContaining(["/admin", "/booking/", "/api/", "/join"]));
  });

  it("the sitemap lists indexable pages only", () => {
    const urls = sitemap().map((e) => new URL(e.url).pathname);
    expect(urls).toEqual(expect.arrayContaining(["/", "/conditions", "/pricing", "/faq", "/book", SERVICES.HOME.path, SERVICES.ONLINE.path]));
    for (const u of urls) expect(u).not.toMatch(/^\/(admin|booking\/|api\/|join)/);
    // Unpublished conditions and draft legal pages are noindex, so they stay out.
    for (const c of CONDITIONS.filter((c) => !c.published)) expect(urls).not.toContain(`/conditions/${c.slug}`);
    for (const legal of ["/privacy", "/terms", "/cancellation-refund", "/medical-disclaimer"]) expect(urls).not.toContain(legal);
  });
});
