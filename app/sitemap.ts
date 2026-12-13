import type { MetadataRoute } from "next";
import { getCities, siteUrl } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = ["es", "en"].map((l) => ({
    url: `${base}/${l}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 1,
    alternates: { languages: { es: `${base}/es`, en: `${base}/en` } },
  }));
  for (const c of getCities()) {
    for (const l of ["es", "en"]) {
      entries.push({
        url: `${base}/${l}/car-rental/${c.id}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.9,
        alternates: { languages: { es: `${base}/es/car-rental/${c.id}`, en: `${base}/en/car-rental/${c.id}` } },
      });
    }
  }
  return entries;
}
