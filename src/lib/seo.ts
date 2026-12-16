export const SITE_URL = "https://studysparkedu.com";
export const SITE_NAME = "StudySpark";
export const OG_IMAGE_URL = `${SITE_URL}/og-image.png`;

export const DEFAULT_SEO_TITLE = "StudySpark - Cameroon GCE revision, past questions, and progress";

export const DEFAULT_SEO_DESCRIPTION =
  "StudySpark helps Cameroonian Form 3, Form 4, Form 5, Lower Sixth, and Upper Sixth students practise GCE O Level and A Level subjects with protected papers, topic courses, cheatsheets, and progress tracking.";

export const FRENCH_SEO_TITLE =
  "StudySpark - Révision BEPC, Probatoire et Baccalauréat au Cameroun";

export const FRENCH_SEO_DESCRIPTION =
  "StudySpark aide les élèves du Cameroun à préparer le BEPC, le Probatoire et le Baccalauréat avec des sujets protégés, des cours par thème, des fiches de révision et un suivi de progression.";

export function canonicalUrl(path = "/") {
  return new URL(path, SITE_URL).href;
}

export function jsonLdScript(schema: unknown) {
  const obj = schema as Record<string, unknown>;
  if (obj?.["@type"] === "SoftwareApplication") {
    const publisher = {
      "@type": "Organization",
      "@id": SITE_URL + "/#organization",
      name: SITE_NAME,
      url: canonicalUrl(),
      logo: canonicalUrl("/icons/icon-512.png"),
    };
    schema = {
      "@context": "https://schema.org",
      "@graph": [
        publisher,
        {
          "@type": "WebSite",
          "@id": SITE_URL + "/#website",
          name: SITE_NAME,
          url: canonicalUrl(),
          inLanguage: ["en-CM", "fr-CM"],
          publisher: { "@id": publisher["@id"] },
        },
        { ...obj, "@id": SITE_URL + "/#app", publisher: { "@id": publisher["@id"] } },
      ],
    };
  }
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

export function alternateLinks(path = "/", frenchPath = "/fr") {
  return [
    { rel: "alternate", hrefLang: "en-CM", href: canonicalUrl(path) },
    { rel: "alternate", hrefLang: "fr-CM", href: canonicalUrl(frenchPath) },
    { rel: "alternate", hrefLang: "x-default", href: canonicalUrl(path) },
  ];
}

export function educationalAppSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    url: SITE_URL,
    image: OG_IMAGE_URL,
    description: DEFAULT_SEO_DESCRIPTION,
    inLanguage: ["en-CM", "fr-CM"],
    audience: {
      "@type": "EducationalAudience",
      educationalRole: "student",
      audienceType: "Cameroon secondary school and GCE candidates",
    },
    educationalLevel: [
      "Form 3",
      "Form 4",
      "Form 5",
      "Lower Sixth",
      "Upper Sixth",
      "Troisième",
      "Première",
      "Terminale",
      "BEPC",
      "Probatoire",
      "Baccalauréat",
      "GCE Ordinary Level",
      "GCE Advanced Level",
    ],
    learningResourceType: [
      "Structural papers",
      "Past question practice",
      "Revision courses",
      "Exam cheatsheets",
      "Progress tracking",
    ],
    areaServed: {
      "@type": "Country",
      name: "Cameroon",
    },
    offers: [
      {
        "@type": "Offer",
        name: "Free preview",
        price: "0",
        priceCurrency: "XAF",
      },
      {
        "@type": "Offer",
        name: "StudySpark Premium",
        price: "1500",
        priceCurrency: "XAF",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "1500",
          priceCurrency: "XAF",
          billingDuration: "P1M",
        },
      },
    ],
  };
}

export function frenchEducationalAppSchema() {
  return {
    ...educationalAppSchema(),
    name: SITE_NAME,
    offers: undefined,
    url: canonicalUrl("/fr"),
    description: FRENCH_SEO_DESCRIPTION,
    inLanguage: "fr-CM",
    audience: {
      "@type": "EducationalAudience",
      educationalRole: "student",
      audienceType: "Élèves francophones du secondaire au Cameroun",
    },
    learningResourceType: [
      "Sujets d'examen",
      "Préparation BEPC",
      "Préparation Probatoire",
      "Préparation Baccalauréat",
      "Cours par thème",
      "Fiches de révision",
      "Suivi de progression",
    ],
  };
}

export function pricingSchema(french = false) {
  const url = canonicalUrl(french ? "/fr/tarifs" : "/pricing");
  const offers = educationalAppSchema().offers.map((offer, i) => ({
    ...offer,
    url,
    name: french ? ["Aperçu gratuit", "Premium mensuel"][i] : offer.name,
  }));
  if (!french)
    offers.push({
      "@type": "Offer",
      name: "Premium yearly",
      price: "12000",
      priceCurrency: "XAF",
      url,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: "12000",
        priceCurrency: "XAF",
        billingDuration: "P1Y",
      },
    });
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url,
    name: french ? "Tarifs StudySpark" : "StudySpark pricing",
    inLanguage: french ? "fr-CM" : "en-CM",
    mainEntity: {
      "@type": "SoftwareApplication",
      "@id": SITE_URL + "/#app",
      name: SITE_NAME,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      offers,
    },
  };
}
export function frenchPricingSchema() {
  return pricingSchema(true);
}
