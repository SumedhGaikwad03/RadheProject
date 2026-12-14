/*
 * PURPOSE:
 * Public area page orchestrator.
 *
 * FLOW:
 * Public Area Discovery Flow: Route /:areaSlug -> AreaPage.
 *
 * RESPONSIBILITY:
 * Coordinates public area page presentation and composes Area sections:
 * 1. Full-bleed AreaHero (with integrated floating brand logo mark)
 * 2. AreaIntro (Identity & Overview)
 * 3. AreaProjects (Portfolio carousel & zero-project state)
 * 4. AreaLeadSection (Area Enquiry)
 * 5. AboutFooter (Site Footer)
 * 6. Communicates area.name context to GlobalHeader for area brand attribution.
 */

import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import "../styles/area.css";
import "../styles/media.css";
import { AboutFooter } from "../components/home/AboutFooter";
import { useSite } from "../components/home/hooks/useSite";
import { AreaHero } from "../components/area/AreaHero";
import { AreaIntro } from "../components/area/AreaIntro";
import { AreaLeadSection } from "../components/area/AreaLeadSection";
import { AreaProjects } from "../components/area/AreaProjects";
import { ExclusiveInterviewSection } from "../components/home/ExclusiveInterviewSection";
import { isFeaturedInterviewArea } from "../config/featured-interview";
import { ContextualEnquiryModal } from "../components/common/ContextualEnquiryModal";
import { useArea } from "../components/area/hooks/useArea";
import { useHeader } from "../context/HeaderContext";
import { useAssistant } from "../context/AssistantContext";

const defaultSiteFallback = {
  name: "Virtual Reality",
  tagline: "Architectural Real Estate Platform",
  description: "Virtual Reality is a real-estate discovery platform showcasing prime residential developments and architectural landmarks.",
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

export function AreaPage() {
  const { areaSlug } = useParams<{ areaSlug: string }>();
  const { area, isLoading, loadError } = useArea(areaSlug);
  const { site } = useSite();
  const { setAreaName } = useHeader();
  const { isOpen: isAssistantOpen, closeAssistant } = useAssistant();

  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const enquiryTriggerRef = useRef<HTMLElement | null>(null);

  // Communicate area.name context to GlobalHeader
  useEffect(() => {
    if (area?.name) {
      setAreaName(area.name);
    }
    return () => {
      setAreaName(null);
    };
  }, [area?.name, setAreaName]);

  const openEnquiryModal = (triggerElement?: HTMLElement | null) => {
    if (isAssistantOpen) {
      closeAssistant({ reset: false });
    }
    if (triggerElement) {
      enquiryTriggerRef.current = triggerElement;
    }
    setIsEnquiryModalOpen(true);
  };

  const handleCloseEnquiryModal = () => {
    setIsEnquiryModalOpen(false);
  };

  if (isLoading) {
    return (
      <div className="home-loading-state" aria-busy="true">
        <p>Loading area...</p>
      </div>
    );
  }

  if (loadError === "not-found" || !area) {
    return (
      <div className="area-not-found-state">
        <h2>Area Not Found</h2>
        <p>The requested area is not available.</p>
      </div>
    );
  }

  return (
    <div className="area-page-container">
      <main className="area-page-main">
        {/* 1. Full-Bleed Atmospheric Hero with Integrated Floating Brand Mark */}
        <AreaHero
          area={area}
          onOpenEnquiry={(triggerEl) => openEnquiryModal(triggerEl)}
        />

        {/* 2. Area Introduction / Identity */}
        <AreaIntro area={area} />

        {/* 3. Projects by Area Portfolio */}
        <AreaProjects area={area} />

        {/* 4. Exclusive Industry Interview (Mahindra Lifespaces) */}
        {isFeaturedInterviewArea(area.slug, area.name) && (
          <div className="area-interview-wrapper">
            <ExclusiveInterviewSection advisoryHref="#area-enquiry" />
          </div>
        )}

        {/* 5. Area Enquiry (In-Page Conversion Section) */}
        <AreaLeadSection area={area} />
      </main>

      {/* Reused Contextual Enquiry Sheet */}
      <ContextualEnquiryModal
        isOpen={isEnquiryModalOpen}
        onClose={handleCloseEnquiryModal}
        contextType="area"
        entityName={area.name}
        areaName={area.name}
        areaId={area.id}
        triggerRef={enquiryTriggerRef}
        initialIntent="REQUEST_CALLBACK"
      />

      {/* 5. Footer */}
      <AboutFooter site={site || defaultSiteFallback} />
    </div>
  );
}
