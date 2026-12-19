/*
 * PURPOSE:
 * Public project page orchestrator enforcing the project discovery and conversion narrative.
 *
 * FLOW:
 * Public Project Discovery Flow: Route /:areaSlug/:locationSlug/:projectSlug -> ProjectPage.
 *
 * RESPONSIBILITY:
 * Thin orchestrator component coordinating public project page presentation, configuration selection state
 * (?configuration=<id>), smooth-scroll CTA contact action, and section ordering:
 * 1. GlobalHeader (rendered via PublicShell)
 * 2. Static Top Hero (ProjectHero)
 * 3. Sticky Sub-Navigation (ProjectSubNav)
 * 4. Project Overview / optional Key Highlights (ProjectOverview)
 * 5. Optional Project Video (ProjectVideoSection)
 * 6. Interior & Exterior Showcase (ProjectInteriorExteriorCarousel)
 * 7. Amenities (ProjectAmenities)
 * 8. Featured Showcase (ProjectHeroCarousel)
 * 9. Available Configurations (ConfigurationSection)
 * 10. Configuration-Specific Media (ConfigurationMediaSection)
 * 11. Location with Location Image (ProjectLocation)
 * 12. Project Gallery / Construction Media (TapToExploreGallery)
 * 13. Area Attribution (ProjectArea)
 * 14. Lead / Enquiry Section (LeadSection), then Footer (AboutFooter)
 */

import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import "../styles/project.css";
import "../styles/configuration.css";
import "../styles/media.css";
import { AboutFooter } from "../components/home/AboutFooter";
import { useSite } from "../components/home/hooks/useSite";
import { ConfigurationMediaSection } from "../components/project/ConfigurationMediaSection";
import { ConfigurationSection } from "../components/project/ConfigurationSection";
import { LeadSection } from "../components/project/LeadSection";
import { ProjectAmenities } from "../components/project/ProjectAmenities";
import { ProjectArea } from "../components/project/ProjectArea";
import { ProjectHero } from "../components/project/ProjectHero";
import { ProjectHeroCarousel } from "../components/project/ProjectHeroCarousel";
import { ProjectInteriorExteriorCarousel } from "../components/project/ProjectInteriorExteriorCarousel";
import { ProjectLocation } from "../components/project/ProjectLocation";
import { ProjectOverview } from "../components/project/ProjectOverview";
import { ProjectSubNav } from "../components/project/ProjectSubNav";
import { ProjectVideoSection } from "../components/project/ProjectVideoSection";
import { TapToExploreGallery } from "../components/project/TapToExploreGallery";
import { ContextualEnquiryModal } from "../components/common/ContextualEnquiryModal";
import { useProject } from "../components/project/hooks/useProject";
import { scrollToElement } from "../scroll/scrollTo";
import { ProjectExploreNav } from "../components/project/ProjectExploreNav";
import { useHeader } from "../context/HeaderContext";
import { useAssistant } from "../context/AssistantContext";

const defaultSiteFallback = {
  name: "Radhe",
  tagline: "Architectural Real Estate Platform",
  description: "Radhe is a real-estate discovery platform showcasing prime residential developments and architectural landmarks.",
  logoUrl: null,
  contact: {
    phone: null,
    email: null,
    address: null,
  },
  homeMedia: [],
  featuredProjects: [],
  areas: [],
};

export function ProjectPage() {
  const { areaSlug, locationSlug, projectSlug } = useParams<{
    areaSlug: string;
    locationSlug: string;
    projectSlug: string;
  }>();

  // URL state: ?configuration=<configurationId>
  const [searchParams, setSearchParams] = useSearchParams();
  const configurationId = searchParams.get("configuration");

  const heroRef = useRef<HTMLDivElement | null>(null);
  const leadSectionRef = useRef<HTMLDivElement | null>(null);
  const contactRef = useRef<HTMLFormElement | null>(null);
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [enquiryIntent, setEnquiryIntent] = useState<"SCHEDULE_VISIT" | "REQUEST_CALLBACK">("SCHEDULE_VISIT");
  const [enquiryConfigId, setEnquiryConfigId] = useState<string | null>(null);
  const [showStickyEnquiry, setShowStickyEnquiry] = useState(false);
  const enquiryTriggerRef = useRef<HTMLElement | null>(null);

  const { project, isLoading, loadError } = useProject(
    areaSlug,
    locationSlug,
    projectSlug,
  );

  const { site } = useSite();
  const { setAreaName } = useHeader();
  const { isOpen: isAssistantOpen, closeAssistant } = useAssistant();

  // Communicate project.area.name context to GlobalHeader
  useEffect(() => {
    if (project?.area?.name) {
      setAreaName(project.area.name);
    }
    return () => {
      setAreaName(null);
    };
  }, [project?.area?.name, setAreaName]);

  const selectedConfiguration = project
    ? project.configurations.find((c) => c.id === configurationId)
    : undefined;

  // Handle configuration selection and smooth scroll to Photos section
  function handleSelectConfiguration(id: string) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (next.get("configuration") === id) {
        next.delete("configuration");
      } else {
        next.set("configuration", id);
      }
      return next;
    });

    if (configurationId !== id) {
      window.location.hash = "photos";
    }
  }

  // Handle URL hash #photos deep link or on-demand scroll
  useEffect(() => {
    if (window.location.hash === "#photos" && selectedConfiguration) {
      const timer = setTimeout(() => {
        const el = document.getElementById("photos");
        if (el) {
          scrollToElement(el);
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [configurationId, selectedConfiguration]);

  // Restrain mobile sticky enquiry bar so it only appears when scrolled past hero and before lead form
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const heroHeight = heroRef.current?.offsetHeight || 450;
      const leadTop = leadSectionRef.current?.offsetTop || document.body.scrollHeight;
      const windowHeight = window.innerHeight;

      const isPastHero = scrollY > heroHeight - 120;
      const isBeforeLead = scrollY + windowHeight < leadTop + 100;

      setShowStickyEnquiry(isPastHero && isBeforeLead);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [project]);

  const openEnquiryModal = (
    triggerElement?: HTMLElement | null,
    configId?: string | null,
    intent: "SCHEDULE_VISIT" | "REQUEST_CALLBACK" = "SCHEDULE_VISIT",
  ) => {
    // If Tara assistant is currently active, dismiss it to avoid overlapping overlays
    if (isAssistantOpen) {
      closeAssistant({ reset: false });
    }
    if (triggerElement) enquiryTriggerRef.current = triggerElement;
    setEnquiryConfigId(configId ?? selectedConfiguration?.id ?? null);
    setEnquiryIntent(intent);
    setIsEnquiryModalOpen(true);
  };

  const handleCloseEnquiryModal = () => {
    setIsEnquiryModalOpen(false);
    setEnquiryConfigId(null);
  };

  if (isLoading) {
    return (
      <div className="home-loading-state" aria-busy="true">
        <p>Loading project details...</p>
      </div>
    );
  }

  if (loadError === "not-found") {
    return (
      <div className="area-not-found-state">
        <h2>Project Not Found</h2>
        <p>The requested project profile is not available.</p>
      </div>
    );
  }

  if (loadError || !project) {
    return (
      <div className="area-not-found-state">
        <h2>Error Loading Project</h2>
        <p>Unable to load project details. Please try again later.</p>
      </div>
    );
  }

  const hasConfigurations = project.configurations.length > 0;
  const hasAmenities = project.amenities.length > 0;
  const hasInteriorExterior = project.media.some(
    (item) => item.category === "INTERIOR" || item.category === "EXTERIOR",
  );
  const hasFeaturedShowcase = project.media.some(
    (item) => item.category === "HERO_CAROUSEL",
  );
  const hasShowcase = hasInteriorExterior || hasFeaturedShowcase;
  const hasGallery = project.media.some(
    (item) => item.type === "IMAGE" && (item.category === "GALLERY" || item.category === "CONSTRUCTION"),
  );

  // Extract location media if present (category === "LOCATION")
  const locationMedia = project.media.find(
    (item) => item.category === "LOCATION",
  );

  // Extract project thumbnail image for modal context
  const primaryHeroMedia =
    project.media.find(
      (item) => item.type === "IMAGE" && item.category === "HERO" && item.isPrimary,
    ) ??
    project.media.find(
      (item) => item.type === "IMAGE" && item.category === "HERO",
    ) ??
    project.media.find((item) => item.type === "IMAGE");

  const projectThumbnailUrl = primaryHeroMedia?.thumbnailUrl || primaryHeroMedia?.url || null;

  // Derive active configuration context for modal
  const activeModalConfig = project.configurations.find(
    (c) => c.id === (enquiryConfigId || selectedConfiguration?.id),
  );

  const modalConfigurationInfo = activeModalConfig
    ? {
        id: activeModalConfig.id,
        name: activeModalConfig.name,
        bhk: activeModalConfig.bhk,
        carpetArea: activeModalConfig.carpetArea,
      }
    : null;

  return (
    <div className="project-page-container">
      <main className="project-page-main">
        {/* 1. Static Top Hero (IMAGE / EMOTION & Primary CTA) */}
        <div ref={heroRef}>
          <ProjectHero
            project={project}
            contactRef={contactRef}
            onOpenEnquiry={(triggerEl, intent) =>
              openEnquiryModal(triggerEl, null, intent)
            }
          />
        </div>

        {/* Sticky Contextual Sub-Navigation */}
        <ProjectSubNav
          hasConfigurations={hasConfigurations}
          hasAmenities={hasAmenities}
          onOpenEnquiry={(triggerEl, intent) =>
            openEnquiryModal(triggerEl, null, intent)
          }
        />

        {/* 2. Project Overview / Identity Narrative and optional Key Highlights */}
        <ProjectOverview project={project} />

        <ProjectExploreNav
          hasConfigurations={hasConfigurations}
          hasShowcase={hasShowcase}
          showcaseTarget={hasInteriorExterior ? "project-showcase-heading" : "project-featured-showcase-heading"}
          hasAmenities={hasAmenities}
          hasGallery={hasGallery}
          onOpenEnquiry={(triggerEl) =>
            openEnquiryModal(triggerEl, null, "SCHEDULE_VISIT")
          }
        />

        {/* 3. Optional project video; the component returns null when unavailable. */}
        <ProjectVideoSection media={project.media} />

        {/* 4. Project Showcase: combined Interior + Exterior carousel */}
        <ProjectInteriorExteriorCarousel media={project.media} />

        {/* 5. Amenities & Features Grid */}
        <ProjectAmenities amenities={project.amenities} />

        {/* 6. Featured showcase: HERO_CAROUSEL media */}
        <ProjectHeroCarousel media={project.media} />

        {/* 7. Available Configurations */}
        <ConfigurationSection
          configurations={project.configurations}
          selectedConfigurationId={configurationId}
          onSelectConfiguration={handleSelectConfiguration}
        />

        {/* 8. Configuration-Specific Media */}
        {selectedConfiguration && (
          <ConfigurationMediaSection
            configuration={selectedConfiguration}
            onOpenEnquiry={(triggerEl) =>
              openEnquiryModal(triggerEl, selectedConfiguration.id, "SCHEDULE_VISIT")
            }
          />
        )}

        {/* 9. Location Section with Location Media Image */}
        <ProjectLocation
          location={project.location}
          locationMedia={locationMedia}
        />

        {/* 10. Tap to Explore Project Gallery; component returns null without valid project images */}
        <TapToExploreGallery media={project.media} />

        {/* 11. Area Attribution Card */}
        <ProjectArea area={project.area} />

        {/* 12. Lead Enquiry Section — final conversion step */}
        <div ref={leadSectionRef}>
          <LeadSection
            project={project}
            selectedConfigurationId={selectedConfiguration?.id ?? null}
            contactRef={contactRef}
            contact={site?.contact}
          />
        </div>
      </main>

      {/* Restrained Mobile Sticky Enquiry Action Bar */}
      {!isEnquiryModalOpen && showStickyEnquiry && (
        <aside className="mobile-sticky-enquiry-bar" aria-label="Mobile quick enquiry">
          <div className="mobile-sticky-enquiry-content">
            <span className="mobile-sticky-project-name">{project.name}</span>
            <button
              type="button"
              className="mobile-sticky-enquiry-btn"
              onClick={(e) => openEnquiryModal(e.currentTarget, null, "SCHEDULE_VISIT")}
            >
              Schedule a Visit →
            </button>
          </div>
        </aside>
      )}

      {/* Contextual Enquiry Modal */}
      <ContextualEnquiryModal
        isOpen={isEnquiryModalOpen}
        onClose={handleCloseEnquiryModal}
        contextType="project"
        entityName={project.name}
        areaName={project.area.name}
        locationName={project.location.name}
        projectThumbnailUrl={projectThumbnailUrl}
        projectId={project.id}
        areaId={project.area.id}
        configurationId={modalConfigurationInfo?.id ?? selectedConfiguration?.id}
        configurationInfo={modalConfigurationInfo}
        triggerRef={enquiryTriggerRef}
        initialIntent={enquiryIntent}
        contact={site?.contact}
      />

      {/* 13. Site Footer */}
      <AboutFooter site={site || defaultSiteFallback} />
    </div>
  );
}
