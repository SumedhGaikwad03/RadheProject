/*
 * PURPOSE:
 * Renders area attribution and link section on the public Project page.
 *
 * FLOW:
 * Public Project Discovery Flow: ProjectPage -> ProjectArea -> Route /:areaSlug.
 *
 * RESPONSIBILITY:
 * Connects the project back to the Area Page using existing area relationship.
 */

import { Link } from "react-router-dom";
import type { Area } from "../../types/project";
import { getOptimizedImageUrl } from "../../utils/image";

type ProjectAreaProps = {
  area: Area;
};

export function ProjectArea({ area }: ProjectAreaProps) {
  const initialLetter = area.name ? area.name.charAt(0).toUpperCase() : "A";

  return (
    <section className="project-area-section" aria-labelledby="project-area-heading">
      <div className="project-area-container">
        <span className="section-eyebrow">AREA</span>
        <h2 id="project-area-heading" className="project-area-title">
          Projects in {area.name}
        </h2>

        <div className="project-area-card">
          {area.bannerMedia ? (
            <div className="project-area-banner-container">
              <img
                src={getOptimizedImageUrl(area.bannerMedia.url)}
                alt={area.bannerMedia.altText || `${area.name} banner`}
                className="project-area-banner-img"
              />
            </div>
          ) : area.logoUrl ? (
            <img
              src={getOptimizedImageUrl(area.logoUrl)}
              alt={`${area.name} logo`}
              className="project-area-logo"
            />
          ) : (
            <div className="project-area-badge" aria-hidden="true">
              {initialLetter}
            </div>
          )}

          <div className="project-area-info">
            <h3 className="area-name-heading">{area.name}</h3>
            <p className="area-tagline">
              {area.description || "Explore all projects and active developments in this area."}
            </p>
            <Link to={`/${area.slug}`} className="project-area-link">
              Explore Area Projects →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
