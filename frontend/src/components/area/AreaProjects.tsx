/*
 * PURPOSE:
 * Renders the project portfolio section for the public Area page.
 *
 * FLOW:
 * Public Area Discovery Flow: AreaPage -> AreaProjects -> Project Card Link to /:areaSlug/:locationSlug/:projectSlug.
 *
 * RESPONSIBILITY:
 * Displays published projects in an editorial horizontal carousel with desktop prev/next controls,
 * mobile CSS scroll-snap, or renders an intentional "Projects coming soon" zero-project state.
 */

import { useRef } from "react";
import { Link } from "react-router-dom";
import type { AreaProjectCard, PublicArea } from "../../types/area";
import { getOptimizedImageUrl } from "../../utils/image";

type AreaProjectsProps = {
  area: PublicArea;
};

function formatStatus(status: string) {
  switch (status) {
    case "READY_TO_MOVE":
      return "Ready to Move";
    case "UPCOMING":
      return "Upcoming";
    case "ONGOING":
      return "Under Construction";
    case "COMPLETED":
      return "Completed";
    case "SOLD_OUT":
      return "Sold Out";
    default:
      return status;
  }
}

export function AreaProjects({ area }: AreaProjectsProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const projects = area.projects;

  const handleScroll = (direction: "left" | "right") => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = direction === "left" ? -340 : 340;
    scrollContainerRef.current.scrollBy({
      left: scrollAmount,
      behavior: "smooth",
    });
  };

  if (projects.length === 0) {
    return (
      <section className="area-projects-section" aria-labelledby="area-projects-heading">
        <div className="section-header-editorial">
          <span className="section-eyebrow">PORTFOLIO</span>
          <h2 id="area-projects-heading" className="section-title">
            Projects in {area.name}
          </h2>
        </div>
        <div className="zero-projects-card">
          <h3 className="zero-projects-title">Projects coming soon.</h3>
          <p className="zero-projects-description">
            Explore upcoming developments in {area.name} as new projects are published.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="area-projects-section" aria-labelledby="area-projects-heading">
      <div className="section-header-with-controls">
        <div>
          <span className="section-eyebrow">PORTFOLIO</span>
          <h2 id="area-projects-heading" className="section-title">
            Projects in {area.name}
          </h2>
        </div>
        <div className="featured-carousel-controls" aria-label="Projects carousel navigation">
          <button
            type="button"
            className="carousel-nav-btn"
            onClick={() => handleScroll("left")}
            aria-label="Previous projects"
            title="Previous"
          >
            ←
          </button>
          <button
            type="button"
            className="carousel-nav-btn"
            onClick={() => handleScroll("right")}
            aria-label="Next projects"
            title="Next"
          >
            →
          </button>
        </div>
      </div>

      <div
        className="featured-project-scroll-container"
        ref={scrollContainerRef}
        tabIndex={0}
        aria-label="Projects in area carousel"
      >
        <div className="featured-project-list">
          {projects.map((project: AreaProjectCard) => {
            const projectPath = `/${area.slug}/${project.location.slug}/${project.slug}`;
            const mediaItem = project.heroImage || project.media;

            return (
              <article key={project.id} className="featured-project-card">
                <Link to={projectPath} className="featured-project-card-link">
                  <div className="featured-project-media">
                    {mediaItem ? (
                      <img
                        src={getOptimizedImageUrl(mediaItem.url, { width: 800 })}
                        alt={mediaItem.altText || project.name}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="project-image-fallback">{project.name}</div>
                    )}
                    <span className="project-status-badge">{formatStatus(project.status)}</span>
                  </div>
                  <div className="featured-project-info">
                    <span className="project-area-tag">{area.name}</span>
                    <h3 className="project-card-title">{project.name}</h3>
                    <p className="project-card-location">{project.location.name}</p>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
