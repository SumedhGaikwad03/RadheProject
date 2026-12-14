/*
 * PURPOSE:
 * Renders the project list section on the public area page.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Maps the published projects belonging to the area into ProjectCard components,
 * or displays an empty state message if none exist.
 */

import type { AreaProjectCard as ProjectCardData } from "../../types/area";
import { ProjectCard } from "./ProjectCard";

type ProjectListProps = {
  areaSlug: string;
  projects: ProjectCardData[];
};

export function ProjectList({ areaSlug, projects }: ProjectListProps) {
  return (
    <section>
      <h2>Projects</h2>
      {projects.length === 0 ? (
        <p>No projects available.</p>
      ) : (
        <div className="area-project-list">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              areaSlug={areaSlug}
              project={project}
            />
          ))}
        </div>
      )}
    </section>
  );
}
