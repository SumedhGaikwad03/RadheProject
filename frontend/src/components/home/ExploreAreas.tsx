/*
 * PURPOSE:
 * Independent area discovery section for the public homepage.
 *
 * FLOW:
 * Homepage Content Flow: HomePage -> ExploreAreas -> Row Link to /:areaSlug.
 *
 * RESPONSIBILITY:
 * Displays an independent, first-class list of published areas directly from site.areas.
 * Uses only the area-owned banner or logo supplied by the site API; it never falls back to project media.
 */

import { Link } from "react-router-dom";
import type { SiteArea } from "../../types/site";
import { getOptimizedImageUrl } from "../../utils/image";

type ExploreAreasProps = {
  areas?: SiteArea[];
};

export function ExploreAreas({ areas = [] }: ExploreAreasProps) {
  return (
    <section id="areas" className="explore-areas-section" aria-labelledby="areas-heading">
      <div className="section-header-editorial">
        <span className="section-eyebrow">AREAS</span>
        <h2 id="areas-heading" className="section-title">
          Sort by Area
        </h2>
        <p className="section-subtitle">
          Explore residential projects organized by area.
        </p>
      </div>

      {areas.length === 0 ? (
        <p className="no-areas-notice">No areas currently available.</p>
      ) : (
        <div className="explore-areas-list" role="list">
          {areas.map((area) => {
            const initialLetter = area.name ? area.name.charAt(0).toUpperCase() : "A";

            return (
              <Link
                key={area.id}
                to={`/${area.slug}`}
                className="area-row-item"
                role="listitem"
              >
                <div className="area-row-content">
                  {area.bannerMedia ? (
                    <img
                      src={getOptimizedImageUrl(area.bannerMedia.thumbnailUrl ?? area.bannerMedia.url, { width: 800 })}
                      alt={area.bannerMedia.altText || `${area.name} area banner`}
                      className="area-row-logo"
                      loading="lazy"
                    />
                  ) : area.logoUrl ? (
                    <img
                      src={getOptimizedImageUrl(area.logoUrl)}
                      alt={`${area.name} area image`}
                      className="area-row-logo"
                      loading="lazy"
                    />
                  ) : (
                    <div className="area-row-badge" aria-hidden="true">
                      {initialLetter}
                    </div>
                  )}
                  <span className="area-row-name">{area.name}</span>
                  <span className="area-row-meta">View Projects</span>
                </div>
                <span className="area-row-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
