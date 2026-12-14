import { scrapeAreaProjectPage } from "./scraper.js";

export async function analyzeImportUrl(url: string) {
  return { data: await scrapeAreaProjectPage(url) };
}
