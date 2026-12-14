/*
 * PURPOSE:
 * Renders the full-bleed atmospheric visual hero section for the public Area page.
 *
 * FLOW:
 * Public Area Discovery Flow: AreaPage -> AreaHero.
 *
 * RESPONSIBILITY:
 * Composes a full-width cinematic hero background with overlay typography and direct enquiry CTA button.
 */

import type { PublicArea } from "../../types/area";
import { scrollToElement } from "../../scroll/scrollTo";
import { getOptimizedImageUrl } from "../../utils/image";

type AreaHeroProps = {
  area: PublicArea;
  onOpenEnquiry?: (triggerEl?: HTMLElement | null) => void;
};

export function AreaHero({ area, onOpenEnquiry }: AreaHeroProps) {
  const heroMedia = area.heroMedia;
  const heroImageUrl = heroMedia?.url ? getOptimizedImageUrl(heroMedia.url) : null;

  function handleHeroCtaClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (onOpenEnquiry) {
      onOpenEnquiry(e.currentTarget);
    } else {
      scrollToElement("area-enquiry-heading");
      const el = document.getElementById("area-enquiry-heading");
      el?.parentElement?.querySelector<HTMLInputElement>("input")?.focus();
    }
  }

  return (
    <section className="area-hero" aria-label={`${area.name} area hero`}>
      <div className="area-hero-media-wrapper">
        {heroImageUrl ? (
          <img
            src={heroImageUrl}
            alt={heroMedia?.altText || `${area.name} area hero`}
            className="area-hero-image"
            loading="eager"
            decoding="async"
          />
        ) : (
          <div className="area-hero-fallback-bg" />
        )}
        <div className="area-hero-gradient-overlay" />
      </div>

      <div className="floating-area-hero-content">
        <span className="area-hero-eyebrow">AREA</span>
        <h1 className="area-hero-headline">{area.name}</h1>

        <div className="area-hero-actions">
          <button
            type="button"
            className="area-hero-contact-btn"
            onClick={handleHeroCtaClick}
          >
            Enquire About {area.name} →
          </button>
        </div>
      </div>
    </section>
  );
}
