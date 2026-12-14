/*
 * PURPOSE:
 * Renders the concise area overview and identity section.
 *
 * FLOW:
 * Public Area Discovery Flow: AreaPage -> AreaIntro.
 *
 * RESPONSIBILITY:
 * Displays area description, overview details, and official website outbound link.
 */

import type { PublicArea } from "../../types/area";

type AreaIntroProps = {
  area: PublicArea;
};

export function AreaIntro({ area }: AreaIntroProps) {
  return (
    <section className="area-intro-section" aria-labelledby="area-about-heading">
      <div className="area-intro-container">
        <span className="section-eyebrow">ABOUT THE AREA</span>
        <h2 id="area-about-heading" className="area-intro-title">
          {area.name}
        </h2>
        {area.description ? (
          <p className="area-intro-description">{area.description}</p>
        ) : (
          <p className="area-intro-description fallback">
            Explore curated residential developments and projects available in this area.
          </p>
        )}
      </div>
    </section>
  );
}
