/*
 * PURPOSE:
 * Generic public Privacy Policy page for the platform.
 *
 * FLOW:
 * AppRouter -> Route /privacy-policy -> PrivacyPolicyPage -> Standard Privacy Policy statement.
 *
 * RESPONSIBILITY:
 * Presents a generic, configurable privacy policy covering data collection, usage, sharing,
 * browser storage, security, retention, user rights, and dynamic firm contact details.
 */

import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useSite } from "../components/home/hooks/useSite";

export function PrivacyPolicyPage() {
  const { site } = useSite();

  // Set document title, meta description, and canonical link dynamically from current origin
  useEffect(() => {
    const companyLabel = site?.name?.trim() || "Radhe";
    const prevTitle = document.title;
    document.title = `Privacy Policy | ${companyLabel}`;

    const descMeta = document.querySelector('meta[name="description"]');
    const prevDesc = descMeta?.getAttribute("content");
    if (descMeta) {
      descMeta.setAttribute(
        "content",
        "Privacy policy outlining how personal information is collected, used, stored, and protected.",
      );
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    let createdCanonical = false;
    const prevCanonical = canonical?.href;

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
      createdCanonical = true;
    }
    canonical.href = `${window.location.origin}/privacy-policy`;

    window.scrollTo(0, 0);

    return () => {
      document.title = prevTitle || companyLabel;
      if (descMeta && prevDesc) {
        descMeta.setAttribute("content", prevDesc);
      }
      if (canonical) {
        if (createdCanonical) {
          canonical.remove();
        } else if (prevCanonical) {
          canonical.href = prevCanonical;
        }
      }
    };
  }, [site?.name]);

  const contact = site?.contact;
  const companyName = site?.name || "Our Company";
  const contactPhone = contact?.phone || "+91 90000 00000";
  const contactEmail = contact?.email || "contact@example.com";
  const contactAddress =
    contact?.address || "123 Sample Street, Suite 100, Sample City, 000000";
  const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://example.com";

  return (
    <div className="privacy-policy-page-container">
      {/* Header / Breadcrumb */}
      <header className="privacy-policy-header">
        <div className="privacy-policy-breadcrumb">
          <Link to="/" className="privacy-breadcrumb-link">
            ← Back to Home
          </Link>
        </div>
        <span className="section-eyebrow">LEGAL & PRIVACY</span>
        <h1 className="privacy-policy-title">Privacy Policy</h1>
        <p className="privacy-policy-meta">
          <strong>Effective Date:</strong> December 2026 &nbsp;|&nbsp; <strong>Last Updated:</strong> December 2026
        </p>
      </header>

      {/* Generic Privacy Document Content */}
      <article className="privacy-policy-article">
        {/* 1. Introduction */}
        <section className="privacy-policy-section">
          <h2>1. Introduction</h2>
          <p>
            Welcome to <strong>{companyName}</strong> ("we," "our," or "us"). This Privacy Policy explains how we
            collect, use, disclose, and safeguard personal information when you visit our website at{" "}
            <a href={siteUrl} className="privacy-inline-link">
              {siteUrl}
            </a>
            , browse listings, submit inquiry forms, or communicate with our team.
          </p>
        </section>

        {/* 2. Information We Collect */}
        <section className="privacy-policy-section">
          <h2>2. Information We Collect</h2>
          <p>We collect only the information reasonably necessary to respond to your inquiries and operate our services:</p>
          <ul>
            <li>
              <strong>Contact Details:</strong> Your name, phone number, and email address when voluntarily submitted
              through inquiry, callback, or consultation forms.
            </li>
            <li>
              <strong>Inquiry Preferences:</strong> Property preferences, preferred locations, budget range,
              preferred timeline, and any additional notes you choose to provide.
            </li>
            <li>
              <strong>Communication Records:</strong> Records of correspondence when you contact us via forms,
              email, phone, or third-party messaging links.
            </li>
            <li>
              <strong>Technical Information:</strong> Standard server and browser metadata (such as IP address, browser
              type, and page timestamps) collected automatically for security, uptime, and performance monitoring.
            </li>
          </ul>
          <div className="privacy-highlight-box">
            <strong>Sensitive Information Notice:</strong> We do not request or collect payment card credentials,
            bank account details, biometric data, or government identification numbers through public website forms.
          </div>
        </section>

        {/* 3. How We Use Information */}
        <section className="privacy-policy-section">
          <h2>3. How We Use Your Information</h2>
          <p>We use the collected information strictly for legitimate business and customer support purposes:</p>
          <ul>
            <li>Responding to property inquiries, sharing requested details, and scheduling visits or consultations.</li>
            <li>Matching your stated requirements with relevant available properties and developments.</li>
            <li>Maintaining platform reliability, preventing spam or abuse, and improving service quality.</li>
            <li>Complying with applicable laws, regulations, and lawful official requests.</li>
          </ul>
        </section>

        {/* 4. Sharing and Disclosure */}
        <section className="privacy-policy-section">
          <h2>4. Sharing and Disclosure</h2>
          <p>
            <strong>We do not sell, rent, or trade your personal information</strong> to third-party data brokers or
            external marketing lists.
          </p>
          <p>We may share information only in the following limited situations:</p>
          <ul>
            <li>
              <strong>Authorized Service Providers:</strong> Hosting, database, cloud storage, and messaging providers
              supporting platform operations under appropriate confidentiality and security controls.
            </li>
            <li>
              <strong>Requested Project Representatives:</strong> Relevant inquiry details needed to fulfill a specific
              property request or scheduled site visit you initiated.
            </li>
            <li>
              <strong>Legal Compliance:</strong> Where disclosure is required by applicable law, court order, or valid
              governmental process.
            </li>
          </ul>
        </section>

        {/* 5. Cookies and Browser Storage */}
        <section className="privacy-policy-section">
          <h2>5. Cookies &amp; Browser Storage</h2>
          <p>
            This website uses essential browser storage (such as session storage and local storage) to support core
            functionality, including preserving search filters, UI preferences, and authenticated administrative
            sessions. We do not use third-party behavioral advertising cookies.
          </p>
        </section>

        {/* 6. External Links */}
        <section className="privacy-policy-section">
          <h2>6. External Links &amp; Third-Party Services</h2>
          <p>
            When you follow external links (such as messaging apps or map providers), your interactions are governed by
            the privacy policies of those respective third-party platforms.
          </p>
        </section>

        {/* 7. Data Security & Retention */}
        <section className="privacy-policy-section">
          <h2>7. Data Security &amp; Retention</h2>
          <p>
            We apply reasonable technical and organizational safeguards, including encrypted HTTPS/TLS transport,
            role-restricted administrative access, and standard credential hashing. Personal data is retained only for
            as long as needed to handle your inquiry or meet legal obligations, after which it is deleted or
            anonymized.
          </p>
        </section>

        {/* 8. Your Rights */}
        <section className="privacy-policy-section">
          <h2>8. Your Privacy Rights</h2>
          <p>Depending on applicable law, you may request access to, correction of, or deletion of your personal data, or opt out of further follow-up communications at any time by contacting us.</p>
        </section>

        {/* 9. Children's Privacy & Policy Updates */}
        <section className="privacy-policy-section">
          <h2>9. Children's Privacy &amp; Policy Updates</h2>
          <p>
            Our services are intended for general audiences and are not directed at minors. We may update this Privacy
            Policy from time to time, with any revisions reflected on this page alongside an updated revision date.
          </p>
        </section>

        {/* 10. Contact Information */}
        <section className="privacy-policy-section privacy-policy-contact-card">
          <h2>10. Contact Information</h2>
          <p>
            If you have questions or requests regarding this Privacy Policy or your personal information, please reach out using the details below:
          </p>
          <div className="privacy-contact-details">
            <p>
              <strong>Firm Name:</strong> {companyName}
            </p>
            <p>
              <strong>Phone:</strong>{" "}
              <a href={`tel:${contactPhone.replace(/\s+/g, "")}`} className="privacy-inline-link">
                {contactPhone}
              </a>
            </p>
            <p>
              <strong>Email:</strong>{" "}
              <a href={`mailto:${contactEmail}`} className="privacy-inline-link">
                {contactEmail}
              </a>
            </p>
            <p>
              <strong>Address:</strong> {contactAddress}
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
