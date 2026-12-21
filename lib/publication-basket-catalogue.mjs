import { publicationCatalogue } from "./publication-catalogue.mjs";
import { PUBLICATIONS } from "./publications.mjs";
import { publication as qualityPerformance } from "./quality-performance-publication.js";
import { LEADERSHIP_SLUG, conversationsBook } from "./leadership-publication.mjs";

const bySlug = new Map(Object.entries(PUBLICATIONS).map(([code, product]) => [product.slug, { code, amount: product.unitAmount, name: product.name, description: product.description }]));
bySlug.set(qualityPerformance.slug, { code: qualityPerformance.code, amount: qualityPerformance.amount, name: qualityPerformance.title, description: "Digital PDF practitioner guide and worksheets." });

// Edition-based leadership products retain their existing edition-selection checkout.
export const basketCatalogue = publicationCatalogue
  .filter(book => ![LEADERSHIP_SLUG, conversationsBook.slug].includes(book.slug) && bySlug.has(book.slug))
  .map(book => ({ ...bySlug.get(book.slug), slug: book.slug, title: book.title, image: book.image || null, format: book.format || "PDF" }));
export const basketProductsBySlug = new Map(basketCatalogue.map(product => [product.slug, product]));
export const basketProductsByCode = new Map(basketCatalogue.map(product => [product.code, product]));
