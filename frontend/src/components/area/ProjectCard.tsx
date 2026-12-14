/*
 * PURPOSE:
 * Renders an individual project card within the area profile context.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Displays project card media (with fallback), project title, location, status badge,
 * featured tag, and public navigation link to the project page.
 */

import { Link } from "react-router-dom";
import type { AreaProjectCard as ProjectCardData } from "../../types/area";
import { getOptimizedImageUrl } from "../../utils/image";

type ProjectCardProps = {
  areaSlug: string;
  project: ProjectCardData;
};

export function ProjectCard({ areaSlug, project }: ProjectCardProps) {
  const projectPath = `/${areaSlug}/${project.location.slug}/${project.slug}`;

  return (
    <article className="area-project-card">
      {project.media ? (
        <img
          src={getOptimizedImageUrl(project.media.url, { width: 800 })}
          alt={project.media.altText ?? `${project.name} project`}
        />
      ) : (
        <div className="project-image-fallback">No project image available.</div>
      )}
      <div>
        <h3>{project.name}</h3>
        <p>{project.location.name}</p>
        <p>Status: {project.status}</p>
        {project.featured && <p>Featured</p>}
        <Link to={projectPath}>View project</Link>
      </div>
    </article>
  );
}
