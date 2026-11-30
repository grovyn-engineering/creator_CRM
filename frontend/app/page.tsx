"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./landing.css";

const CATEGORIES = [
  "Food and Culinary",
  "Travel and Tourism",
  "Photography",
  "Film and Production",
  "Videography",
  "Fashion and Style",
  "Beauty",
  "Fitness and Wellness",
  "Lifestyle",
  "Music",
  "Art and Illustration",
  "Comedy and Entertainment",
  "Education",
  "Technology",
  "Gaming",
  "Business",
  "Culture and Community",
  "Other Creative Fields",
];

const CG_DISTRICTS = [
  "Balod",
  "Baloda Bazar-Bhatapara",
  "Balrampur-Ramanujganj",
  "Bastar",
  "Bemetara",
  "Bijapur",
  "Bilaspur",
  "Dantewada",
  "Dhamtari",
  "Durg",
  "Gariaband",
  "Gaurela-Pendra-Marwahi",
  "Janjgir-Champa",
  "Jashpur",
  "Kabirdham",
  "Kanker",
  "Khairagarh-Chhuikhadan-Gandai",
  "Kondagaon",
  "Korba",
  "Koriya",
  "Mahasamund",
  "Manendragarh-Chirmiri-Bharatpur",
  "Mohla-Manpur-Ambagarh Chowki",
  "Mungeli",
  "Narayanpur",
  "Raigarh",
  "Raipur",
  "Rajnandgaon",
  "Sakti",
  "Sarangarh-Bilaigarh",
  "Sukma",
  "Surajpur",
  "Surguja",
];

const FINDER_CITIES = [
  "Raipur",
  "Bhilai",
  "Durg",
  "Bilaspur",
  "Jagdalpur",
  "Korba",
  "Raigarh",
  "Ambikapur",
  "Rajnandgaon",
];

const INDUSTRIES = [
  "Restaurant or café",
  "Hotel, travel or tourism",
  "Fashion or retail",
  "Beauty or wellness",
  "Food or FMCG brand",
  "Education",
  "Events",
  "Real estate",
  "Agency",
  "Other",
];

const BUDGETS = [
  "Under ₹25,000",
  "₹25,000 to ₹1,00,000",
  "₹1,00,000 to ₹5,00,000",
  "Above ₹5,00,000",
  "Barter or product exchange",
  "Not sure yet",
];

const TIMELINES = ["This month", "In 1 to 3 months", "Later", "Just exploring"];

const COMING_SOON = new Set(["instagramAutomation", "opportunities"]);

const WORKSPACE_SLIDES = [
  { title: "Today dashboard" },
  { title: "Creator profile" },
  { title: "Brand deals" },
  { title: "Invoices and payments" },
  { title: "Content planner" },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getApiBase(): string {
  if (typeof window !== "undefined" && window.location.port === "3000") {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }
  return process.env.NEXT_PUBLIC_API_URL ?? "";
}

function uid(): string {
  if (typeof window !== "undefined" && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normaliseInstagram(v: string): string | null {
  const s = v.trim();
  if (!s) return "";
  const m = s.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i);
  if (m) return m[1]!.toLowerCase();
  const h = s.replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(h) ? h.toLowerCase() : null;
}

function validPhone(ph: string): boolean {
  return !ph || /^(\+91)?[6-9]\d{9}$/.test(ph) || /^\+\d{8,15}$/.test(ph);
}

function dirUrl(params: { cat?: string; city?: string }): string {
  const q = new URLSearchParams();
  if (params.cat) q.set("cat", params.cat);
  if (params.city) q.set("city", params.city);
  const s = q.toString();
  return `/creators${s ? `?${s}` : ""}`;
}

function SoonBadge() {
  return (
    <span className="soon-badge">
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      Coming soon
    </span>
  );
}

export default function HomePage() {
  const router = useRouter();

  // Finder state
  const [fCat, setFCat] = React.useState("Any creator");
  const [fCity, setFCity] = React.useState("Anywhere");

  // Hero collage images fallback
  const [heroImgs, setHeroImgs] = React.useState({
    photo: true,
    food: true,
    film: true,
  });

  // Easter eggs
  const [egg1Open, setEgg1Open] = React.useState(false);
  const [egg2Open, setEgg2Open] = React.useState(false);

  // Workspace slider
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const [slideIdx, setSlideIdx] = React.useState(0);
  const [slideStatus, setSlideStatus] = React.useState("");

  // Dialog refs
  const applyDlgRef = React.useRef<HTMLDialogElement | null>(null);
  const brandDlgRef = React.useRef<HTMLDialogElement | null>(null);

  // Creator application state
  const [aStep, setAStep] = React.useState<1 | 2>(1);
  const [aSubmissionId, setASubmissionId] = React.useState(() => uid());
  const [aBusy, setABusy] = React.useState(false);
  const [aAlert, setAAlert] = React.useState<string | null>(null);
  const [aDone, setADone] = React.useState<{ ref: string; email: string } | null>(null);
  const [aForm, setAForm] = React.useState({
    fullName: "",
    email: "",
    category: "",
    location: "",
    city: "",
    instagram: "",
    otherLink: "",
    intro: "",
    phone: "",
    ageConfirmed: false,
    consent: false,
    website_hp: "",
  });
  const [aErr, setAErr] = React.useState<Record<string, string>>({});

  // Brand requirement state
  const [bSubmissionId, setBSubmissionId] = React.useState(() => uid());
  const [bBusy, setBBusy] = React.useState(false);
  const [bAlert, setBAlert] = React.useState<string | null>(null);
  const [bDone, setBDone] = React.useState<{ ref: string; email: string } | null>(null);
  const [bForm, setBForm] = React.useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    website: "",
    city: "",
    industry: "",
    creatorCategory: "",
    budget: "",
    timeline: "",
    message: "",
    consent: false,
    website_hp: "",
  });
  const [bErr, setBErr] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const closeEggs = () => {
      setEgg1Open(false);
      setEgg2Open(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeEggs();
    };
    document.addEventListener("click", closeEggs);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", closeEggs);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const openDlg = (which: "apply" | "brand") => {
    const dlg = which === "apply" ? applyDlgRef.current : brandDlgRef.current;
    if (!dlg) return;
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  };

  const closeDlg = (which: "apply" | "brand") => {
    const dlg = which === "apply" ? applyDlgRef.current : brandDlgRef.current;
    dlg?.close();
  };

  const resetApplyIfDone = () => {
    if (aDone) {
      setADone(null);
      setAAlert(null);
      setAStep(1);
      setAErr({});
      setAForm({
        fullName: "",
        email: "",
        category: "",
        location: "",
        city: "",
        instagram: "",
        otherLink: "",
        intro: "",
        phone: "",
        ageConfirmed: false,
        consent: false,
        website_hp: "",
      });
    }
  };

  const resetBrandIfDone = () => {
    if (bDone) {
      setBDone(null);
      setBAlert(null);
      setBErr({});
      setBForm({
        name: "",
        company: "",
        email: "",
        phone: "",
        website: "",
        city: "",
        industry: "",
        creatorCategory: "",
        budget: "",
        timeline: "",
        message: "",
        consent: false,
        website_hp: "",
      });
    }
  };

  const goToSlide = (i: number, smooth = true) => {
    const clamped = Math.max(0, Math.min(WORKSPACE_SLIDES.length - 1, i));
    setSlideIdx(clamped);
    setSlideStatus(
      `Slide ${clamped + 1} of ${WORKSPACE_SLIDES.length}: ${WORKSPACE_SLIDES[clamped]!.title}`
    );
    const track = trackRef.current;
    if (track) {
      track.scrollTo({
        left: clamped * track.clientWidth,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  };

  const handleFinderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      dirUrl({
        cat: fCat === "Any creator" ? "" : fCat,
        city: fCity === "Anywhere" ? "" : fCity,
      })
    );
  };

  const validateApplyA = (): boolean => {
    const errs: Record<string, string> = {};
    if (aForm.fullName.trim().length < 2) errs.fullName = "Please enter your full name.";
    if (!EMAIL_RE.test(aForm.email.trim())) errs.email = "Please enter a valid email address.";
    if (!aForm.category) errs.category = "Please choose a category.";
    setAErr((prev) => ({
      ...prev,
      fullName: errs.fullName || "",
      email: errs.email || "",
      category: errs.category || "",
    }));
    return Object.keys(errs).length === 0;
  };

  const validateApplyB = (): boolean => {
    const errs: Record<string, string> = {};
    if (!aForm.location) errs.location = "Please choose where you are based.";
    const ig = normaliseInstagram(aForm.instagram);
    const link = aForm.otherLink.trim();
    if (ig === null) {
      errs.instagram =
        "That doesn't look like an Instagram handle. Use letters, numbers, dots or underscores.";
    }
    if (link && !/^https?:\/\/\S+\.\S+/.test(link)) {
      errs.otherLink = "Please enter a full link starting with https://";
    } else if (ig === "" && !link) {
      errs.otherLink = "Please add your Instagram handle or one link to your work.";
    }
    if (!validPhone(aForm.phone.replace(/[\s-]/g, ""))) {
      errs.phone = "Please enter a valid phone number, or leave it empty.";
    }
    if (!aForm.ageConfirmed) {
      errs.ageConfirmed = "Grovyn is currently open to creators aged 18 and over.";
    }
    if (!aForm.consent) {
      errs.consent = "Please agree so we can review your application.";
    }
    setAErr((prev) => ({
      ...prev,
      location: errs.location || "",
      instagram: errs.instagram || "",
      otherLink: errs.otherLink || "",
      phone: errs.phone || "",
      ageConfirmed: errs.ageConfirmed || "",
      consent: errs.consent || "",
    }));
    return Object.keys(errs).length === 0;
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aBusy) return;
    setAAlert(null);
    if (!validateApplyB()) return;
    if (aForm.website_hp) return;

    const payload = {
      submissionId: aSubmissionId,
      fullName: aForm.fullName.trim(),
      email: aForm.email.trim().toLowerCase(),
      category: aForm.category,
      location: aForm.location,
      city: aForm.city.trim() || null,
      instagram: normaliseInstagram(aForm.instagram) || null,
      otherLink: aForm.otherLink.trim() || null,
      intro: aForm.intro.trim() || null,
      phone: aForm.phone.replace(/[\s-]/g, "") || null,
      ageConfirmed: true,
      consentVersion: "2026-11-v1",
      website_hp: "",
      source: "landing",
    };

    setABusy(true);
    try {
      const res = await fetch(`${getApiBase()}/api/v1/creator-applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 200 || res.status === 201) {
        const ref = data?.reference || data?.applicationReference || data?.data?.reference || "";
        setADone({ ref, email: payload.email });
        setASubmissionId(uid());
        return;
      }
      if (res.status === 409) {
        setAAlert(
          "You already have an application with this email. Check your inbox for the reference, or sign in to see its status."
        );
        return;
      }
      if (res.status === 422) {
        const fields = data?.error?.fields || {};
        setAErr((prev) => ({ ...prev, ...fields }));
        if (fields.fullName || fields.email || fields.category || fields.name) {
          setAStep(1);
        }
        setAAlert("Please check the highlighted fields.");
        return;
      }
      if (res.status === 429) {
        setAAlert(
          "Too many attempts. Please wait a few minutes and try again. Your details are still here."
        );
        return;
      }
      if (res.status === 503) {
        setAAlert(
          "Applications are paused for a short while. Your details are still here, so please try again later."
        );
        return;
      }
      setAAlert("Something went wrong on our side. Your details are still here. Please try again.");
    } catch {
      setAAlert(
        "We couldn't reach Grovyn. Check your connection and try again. Your details are still here."
      );
    } finally {
      setABusy(false);
    }
  };

  const validateBrand = (): boolean => {
    const errs: Record<string, string> = {};
    if (bForm.name.trim().length < 2) errs.name = "Please enter your name.";
    if (bForm.company.trim().length < 2) errs.company = "Please enter your business or brand name.";
    if (!EMAIL_RE.test(bForm.email.trim())) errs.email = "Please enter a valid email address.";
    if (!validPhone(bForm.phone.replace(/[\s-]/g, ""))) {
      errs.phone = "Please enter a valid phone number, or leave it empty.";
    }
    if (bForm.city.trim().length < 2) errs.city = "Please enter your city.";
    if (!bForm.industry) errs.industry = "Please choose your industry.";
    if (!bForm.creatorCategory) errs.creatorCategory = "Please choose the creators you need.";
    if (!bForm.budget) errs.budget = "Please choose a budget range.";
    if (!bForm.timeline) errs.timeline = "Please choose when you need this.";
    if (bForm.message.trim().length < 20) {
      errs.message = "Please describe what you need (at least 20 characters).";
    }
    if (!bForm.consent) {
      errs.consent = "Please agree so we can share your requirement with creators.";
    }
    setBErr(errs);
    return Object.keys(errs).length === 0;
  };

  const handleBrandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bBusy) return;
    setBAlert(null);
    if (!validateBrand()) return;
    if (bForm.website_hp) return;

    const payload = {
      submissionId: bSubmissionId,
      name: bForm.name.trim(),
      company: bForm.company.trim(),
      email: bForm.email.trim().toLowerCase(),
      phone: bForm.phone.replace(/[\s-]/g, "") || null,
      website: bForm.website.trim() || null,
      city: bForm.city.trim(),
      industry: bForm.industry,
      creatorCategory: bForm.creatorCategory,
      budget: bForm.budget,
      timeline: bForm.timeline,
      message: bForm.message.trim(),
      consentVersion: "2026-11-v1",
      website_hp: "",
      source: "landing",
    };

    setBBusy(true);
    try {
      const res = await fetch(`${getApiBase()}/api/v1/brand-enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 200 || res.status === 201) {
        const ref = data?.reference || data?.enquiryReference || data?.data?.reference || "";
        setBDone({ ref, email: payload.email });
        setBSubmissionId(uid());
        return;
      }
      if (res.status === 409) {
        setBAlert(
          "We already received a similar requirement from this email in the last day. We'll be in touch soon."
        );
        return;
      }
      if (res.status === 422) {
        const fields = data?.error?.fields || {};
        setBErr((prev) => ({ ...prev, ...fields }));
        setBAlert("Please check the highlighted fields.");
        return;
      }
      if (res.status === 429) {
        setBAlert("Too many attempts. Please wait a few minutes and try again.");
        return;
      }
      setBAlert("Something went wrong on our side. Your details are still here. Please try again.");
    } catch {
      setBAlert(
        "We couldn't reach Grovyn. Check your connection and try again. Your details are still here."
      );
    } finally {
      setBBusy(false);
    }
  };

  const locationsList = CG_DISTRICTS.map((d) => `${d}, Chhattisgarh`).concat([
    "Elsewhere in India",
    "Outside India",
  ]);

  return (
    <div className="grovyn-landing">
      <header className="nav">
        <div className="wrap">
          <a className="logo" href="#top" aria-label="Grovyn home">
            GROVYN<span>✱</span>
          </a>
          <nav className="nav-links" aria-label="Main">
            <a href="#network">Creator network</a>
            <a href="#everything">What you get</a>
            <a href="#brands">For brands</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="actions">
            <Link className="btn sm hide-s" href="/login">
              Sign in
            </Link>
            <button
              className="btn sm pri"
              type="button"
              onClick={() => openDlg("apply")}
              aria-label="Apply for your free creator profile"
            >
              <span className="lbl-long">Apply for your free creator profile</span>
              <span className="lbl-short" aria-hidden="true">
                Apply free
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* HERO */}
        <section className="hero" id="top">
          <div className="wrap">
            <div>
              <p className="greet" lang="hi">
                जय छत्तीसगढ़ महतारी।
              </p>
              <span className="pill mono">
                <i aria-hidden="true" />
                Founding batch open · Free to join
              </span>
              <h1>
                CG ke creators.
                <br />
                <span className="v">Ab sab ek jagah.</span>
              </h1>
              <p className="lead">
                A professional network and workspace for creators. Showcase your work, connect with
                fellow creators, get discovered by brands and manage your collaborations,
                deliverables and payments in one place.
              </p>
              <p className="slogan">
                <span>Dikho. Judo. Kamao.</span>
              </p>
              <p className="scope">
                <b>Starting in Chhattisgarh.</b> Open to creators across India.
              </p>

              <form
                className="finder"
                onSubmit={handleFinderSubmit}
                role="search"
                aria-label="Find creators"
              >
                <div className="f">
                  <label htmlFor="fCat">Find a</label>
                  <select id="fCat" value={fCat} onChange={(e) => setFCat(e.target.value)}>
                    {["Any creator", ...CATEGORIES].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="f">
                  <label htmlFor="fCity">In</label>
                  <select id="fCity" value={fCity} onChange={(e) => setFCity(e.target.value)}>
                    {["Anywhere", ...FINDER_CITIES].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn verm" type="submit">
                  Search
                </button>
              </form>

              <div className="cta-row">
                <button className="btn pri" type="button" onClick={() => openDlg("apply")}>
                  Apply for your free creator profile
                </button>
                <button className="btn" type="button" onClick={() => openDlg("brand")}>
                  I&apos;m a brand
                </button>
              </div>
              <div className="ticks">
                <span>Free to join</span>
                <span>No follower minimum</span>
                <span>Every application reviewed by a person</span>
              </div>
            </div>

            <div className="collage" aria-hidden="true">
              <figure className="frame f2">
                <span className="tape" />
                <div className="ph">
                  {heroImgs.photo && (
                    <img
                      src="/assets/hero-photo.jpg"
                      alt=""
                      onError={() => setHeroImgs((s) => ({ ...s, photo: false }))}
                    />
                  )}
                </div>
                <div className="lb">
                  <span>Photography</span>
                  <span>✱</span>
                </div>
              </figure>
              <figure className="frame f1">
                <span className="tape" />
                <div className="ph">
                  {heroImgs.food && (
                    <img
                      src="/assets/hero-food.jpg"
                      alt=""
                      onError={() => setHeroImgs((s) => ({ ...s, food: false }))}
                    />
                  )}
                </div>
                <div className="lb">
                  <span>Food</span>
                  <span>✱</span>
                </div>
              </figure>
              <figure className="frame f3">
                <span className="tape" />
                <div className="ph">
                  {heroImgs.film && (
                    <img
                      src="/assets/hero-film.jpg"
                      alt=""
                      onError={() => setHeroImgs((s) => ({ ...s, film: false }))}
                    />
                  )}
                </div>
                <div className="lb">
                  <span>Film</span>
                  <span>✱</span>
                </div>
              </figure>
              <div className="toast-chip tc1">
                <b>✱</b>New brand enquiry
              </div>
              <div className="toast-chip tc2">
                <b>↗</b>Collab request from a creator
              </div>
              <div className="toast-chip tc3">
                <b>✓</b>Invoice marked paid
              </div>
              <div className="badge">
                <svg viewBox="0 0 120 120">
                  <defs>
                    <path
                      id="circ"
                      d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0"
                    />
                  </defs>
                  <circle
                    cx="60"
                    cy="60"
                    r="58"
                    fill="#FFFDF8"
                    stroke="#16130E"
                    strokeWidth="2"
                  />
                  <text
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="9.6"
                    fontWeight="700"
                    letterSpacing="2"
                    fill="#16130E"
                  >
                    <textPath href="#circ">
                      MADE IN CHHATTISGARH · MADE IN CHHATTISGARH ·
                    </textPath>
                  </text>
                </svg>
                <div className="core">✱</div>
              </div>
            </div>
          </div>
        </section>

        {/* DISTRICT TICKER */}
        <div className="ticker" role="region" aria-label="Chhattisgarh districts">
          <button
            className="star"
            type="button"
            aria-describedby="egg1"
            aria-label="A small surprise"
            onMouseEnter={() => setEgg1Open(true)}
            onMouseLeave={() => setEgg1Open(false)}
            onFocus={() => setEgg1Open(true)}
            onBlur={() => setEgg1Open(false)}
            onClick={(e) => {
              e.stopPropagation();
              setEgg1Open((v) => !v);
            }}
          >
            ✱
          </button>
          <span className="egg" id="egg1" role="tooltip" hidden={!egg1Open} lang="hne">
            छत्तीसगढ़िया सबले बढ़िया!
          </span>
          <div className="viewport">
            <div className="track" aria-hidden="true">
              {CG_DISTRICTS.concat(CG_DISTRICTS).map((d, i) => (
                <span key={`${d}-${i}`}>{d}</span>
              ))}
            </div>
          </div>
        </div>

        {/* PAIN -> SOLUTION */}
        <section id="why">
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">Why creators join</span>
              <h2>Your work deserves more than a scattered inbox.</h2>
            </div>
            <div className="pain">
              <div className="pc">
                <div className="before">
                  <span className="mono">The reality</span>Getting discovered shouldn&apos;t depend
                  only on how many people already follow you.
                </div>
                <div className="after">
                  <span className="mono">With Grovyn</span>
                  <b>Get discovered</b>
                  <p>
                    Your profile appears in the creator directory, where brands and creators search
                    by category, city and language.
                  </p>
                </div>
              </div>
              <div className="pc">
                <div className="before">
                  <span className="mono">The reality</span>Finding the right creative collaborators
                  often depends on who you already know.
                </div>
                <div className="after">
                  <span className="mono">With Grovyn</span>
                  <b>Build your circle</b>
                  <p>
                    Discover creators and creative professionals, connect, and send collaboration
                    ideas they can accept or decline.
                  </p>
                </div>
              </div>
              <div className="pc">
                <div className="before">
                  <span className="mono">The reality</span>Your best work deserves a professional
                  space of its own.
                </div>
                <div className="after">
                  <span className="mono">With Grovyn</span>
                  <b>A professional profile</b>
                  <p>
                    Your best work, services and details on one page, plus a media kit PDF you can
                    send to any brand.
                  </p>
                </div>
              </div>
              <div className="pc">
                <div className="before">
                  <span className="mono">The reality</span>Opportunities, conversations and
                  deadlines can get scattered across different apps.
                </div>
                <div className="after">
                  <span className="mono">With Grovyn</span>
                  <b>One place for your work</b>
                  <p>
                    Brands, deals, follow-ups, deliverables and revision rounds, with a Today list
                    of what needs you.
                  </p>
                </div>
              </div>
              <div className="pc">
                <div className="before">
                  <span className="mono">The reality</span>Keeping track of invoices, pending
                  payments and follow-ups shouldn&apos;t be another full-time job.
                </div>
                <div className="after">
                  <span className="mono">With Grovyn</span>
                  <b>Money, organised</b>
                  <p>
                    Create invoices, record part-payments, see what&apos;s due and send polite
                    reminders. Records only; Grovyn doesn&apos;t move money.
                  </p>
                </div>
              </div>
              <div className="pc">
                <div className="before">
                  <span className="mono">The reality</span>It isn&apos;t always easy to tell a
                  genuine brand opportunity from a suspicious enquiry.
                </div>
                <div className="after">
                  <span className="mono">With Grovyn</span>
                  <b>Enquiries reviewed first</b>
                  <p>
                    Brand enquiries sent through Grovyn are reviewed by our team before they reach
                    you. Report or block anyone who isn&apos;t genuine.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BEYOND FOLLOWERS / START HERE */}
        <section className="beyond">
          <div className="wrap">
            <div className="bgrid">
              <div className="bcard">
                <span className="mono" style={{ color: "var(--verm)" }}>
                  Our belief
                </span>
                <h2 style={{ marginTop: 10 }}>Beyond followers. Built around your work.</h2>
                <p>
                  Grovyn welcomes creators for their work, skills and creativity. There&apos;s no
                  minimum follower count. Photographers, editors, filmmakers, musicians, writers and
                  every kind of creative professional belong here.
                </p>
              </div>
              <div className="bcard alt">
                <span className="mono">Start here. Grow anywhere.</span>
                <h2 style={{ marginTop: 10 }}>Starting in Chhattisgarh. Open to all of India.</h2>
                <p>
                  We&apos;re building the network city by city, with real creators, so it stays
                  genuine and useful. Creators from anywhere in India can join today. Chhattisgarh
                  is where we start, not where we stop.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* NETWORK */}
        <section className="network" id="network">
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">The creator network</span>
              <h2>A professional network for people who create.</h2>
              <p className="lead">
                Meet creators, photographers, filmmakers, editors and creative professionals.
                Discover different skills, build your professional circle and find people to create
                something meaningful together.
              </p>
              <p className="net-sub">Your creative network goes beyond your city.</p>
            </div>

            <div className="net-grid">
              <ul className="net-list">
                <li>
                  <span className="n">01</span>
                  <div>
                    <b>Discover by skill, category, city and language</b>Find people whose work
                    fits your next project, in Chhattisgarh and across India.
                  </div>
                </li>
                <li>
                  <span className="n">02</span>
                  <div>
                    <b>See their best work in seconds</b>Every profile shows featured work,
                    services and what they&apos;re open to.
                  </div>
                </li>
                <li>
                  <span className="n">03</span>
                  <div>
                    <b>Connect and collaborate</b>Send connection and collaboration requests. They
                    choose to accept or decline.
                  </div>
                </li>
                <li>
                  <span className="n">04</span>
                  <div>
                    <b>Get found by brands</b>Brands browse the same directory and send enquiries
                    that reach you after review.
                  </div>
                </li>
              </ul>

              <div>
                <div className="dirmock" aria-label="Illustration of the creator directory">
                  <span className="note">Illustration</span>
                  <div className="dm-search">
                    <span className="on">Photography</span>
                    <span>Raipur</span>
                    <span>Pune</span>
                    <span className="on">Hindi</span>
                    <span>Open to collabs</span>
                  </div>
                  <div className="dm-cards">
                    <div className="dmc">
                      <div className="cv" style={{ backgroundColor: "#DCE0FF" }} />
                      <div className="bd">
                        <div className="av" style={{ background: "var(--cob)" }}>
                          ✱
                        </div>
                        <div className="l1" />
                        <div className="l2">Photography · Bilaspur</div>
                        <div className="bt">
                          <i className="k">Connect</i>
                          <i>View</i>
                        </div>
                      </div>
                    </div>
                    <div className="dmc">
                      <div className="cv" style={{ backgroundColor: "#FFD3C5" }} />
                      <div className="bd">
                        <div className="av">✱</div>
                        <div className="l1" />
                        <div className="l2">Food · Raipur</div>
                        <div className="bt">
                          <i className="k">Connect</i>
                          <i>View</i>
                        </div>
                      </div>
                    </div>
                    <div className="dmc">
                      <div className="cv" style={{ backgroundColor: "var(--lime)" }} />
                      <div className="bd">
                        <div className="av" style={{ background: "var(--verm)" }}>
                          ✱
                        </div>
                        <div className="l1" />
                        <div className="l2">Film · Durg</div>
                        <div className="bt">
                          <i className="k">Connect</i>
                          <i>View</i>
                        </div>
                      </div>
                    </div>
                    <div className="dmc">
                      <div className="cv" style={{ backgroundColor: "#FBF0D9" }} />
                      <div className="bd">
                        <div className="av">✱</div>
                        <div className="l1" />
                        <div className="l2">Editing · Pune</div>
                        <div className="bt">
                          <i className="k">Connect</i>
                          <i>View</i>
                        </div>
                      </div>
                    </div>
                    <div className="dmc">
                      <div className="cv" style={{ backgroundColor: "#E7F3E9" }} />
                      <div className="bd">
                        <div className="av" style={{ background: "var(--cob)" }}>
                          ✱
                        </div>
                        <div className="l1" />
                        <div className="l2">Music · Bilaspur</div>
                        <div className="bt">
                          <i className="k">Connect</i>
                          <i>View</i>
                        </div>
                      </div>
                    </div>
                    <div className="dmc">
                      <div className="cv" style={{ backgroundColor: "#F7C6D9" }} />
                      <div className="bd">
                        <div className="av" style={{ background: "var(--verm)" }}>
                          ✱
                        </div>
                        <div className="l1" />
                        <div className="l2">Travel · Jagdalpur</div>
                        <div className="bt">
                          <i className="k">Connect</i>
                          <i>View</i>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div
                  className="cta-row"
                  style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 26 }}
                >
                  <button className="btn lime" type="button" onClick={() => openDlg("apply")}>
                    Apply to join the network
                  </button>
                  <Link className="btn" href="/creators">
                    Browse creators
                  </Link>
                </div>
              </div>
            </div>

            <div className="cats" aria-label="Browse by category">
              {CATEGORIES.slice(0, 12).map((c) => (
                <Link key={c} href={dirUrl({ cat: c })}>
                  {c}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* WHAT YOU GET */}
        <section id="everything">
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">What you get</span>
              <h2>Your creator work, in one place.</h2>
              <p className="lead">
                Not just a link in bio. A professional profile, a creator network and a business
                workspace, built for how creators in India work. Free to join.
              </p>
            </div>
            <div className="stack">
              <div className="groupname">Get discovered</div>
              <div className="ft g1">
                <div className="ic" aria-hidden="true">
                  ✱
                </div>
                <h3>Creator profile</h3>
                <p>Your page at creator.grovyn.in, ready for your Instagram bio and WhatsApp.</p>
              </div>
              <div className="ft g1">
                <div className="ic" aria-hidden="true">
                  ▦
                </div>
                <h3>Portfolio and best work</h3>
                <p>Feature your strongest Reels, videos and photos, in the order you choose.</p>
              </div>
              <div className="ft g1">
                <div className="ic" aria-hidden="true">
                  ⬇
                </div>
                <h3>Media kit PDF</h3>
                <p>Built from your profile. Download and send it to any brand.</p>
              </div>
              <div className="ft g1">
                <div className="ic" aria-hidden="true">
                  ⌕
                </div>
                <h3>Directory listing</h3>
                <p>Brands and creators find you by category, city and language.</p>
              </div>

              <div className="groupname">Grow your network</div>
              <div className="ft g2">
                <div className="ic" aria-hidden="true">
                  ◎
                </div>
                <h3>Discover creators</h3>
                <p>Find creative people across Chhattisgarh and India for your next project.</p>
              </div>
              <div className="ft g2">
                <div className="ic" aria-hidden="true">
                  ⇄
                </div>
                <h3>Connections</h3>
                <p>Save creators and build your professional circle.</p>
              </div>
              <div className="ft g2">
                <div className="ic" aria-hidden="true">
                  ✦
                </div>
                <h3>Collaboration requests</h3>
                <p>Share a collab idea with another creator, and track it when they say yes.</p>
              </div>
              <div className="ft g2">
                <div className="ic" aria-hidden="true">
                  ✉
                </div>
                <h3>Brand enquiries</h3>
                <p>Enquiries reviewed by our team reach your workspace. You decide.</p>
              </div>

              <div className="groupname">Run your business</div>
              <div className="ft g3">
                <div className="ic" aria-hidden="true">
                  ☀
                </div>
                <h3>Today dashboard</h3>
                <p>Replies, deadlines and payments that need you, in one list.</p>
              </div>
              <div className="ft g3">
                <div className="ic" aria-hidden="true">
                  ↗
                </div>
                <h3>Deals and brands</h3>
                <p>
                  Keep track of brand enquiries, conversations and follow-up reminders in one place.
                </p>
              </div>
              <div className="ft g3">
                <div className="ic" aria-hidden="true">
                  ☑
                </div>
                <h3>Collaborations</h3>
                <p>Briefs, deliverables, revision rounds, publish dates and usage rights.</p>
              </div>
              <div className="ft g3">
                <div className="ic" aria-hidden="true">
                  ₹
                </div>
                <h3>Invoices and payments</h3>
                <p>Create invoices, record part-payments and send polite reminders.</p>
              </div>
              <div className="ft g3">
                <div className="ic" aria-hidden="true">
                  ▤
                </div>
                <h3>Content planner</h3>
                <p>Plan ideas and posting dates alongside your brand work.</p>
              </div>
              <div className="ft g3">
                <div className="ic" aria-hidden="true">
                  ▲
                </div>
                <h3>Profile insights</h3>
                <p>Real profile views and shares. No borrowed or estimated numbers.</p>
              </div>
              <div className="ft g3">
                <div className="ic" aria-hidden="true">
                  ⛨
                </div>
                <h3>Report and block</h3>
                <p>Report suspicious enquiries and block anyone who isn&apos;t genuine.</p>
              </div>
              <div className={`ft g3${COMING_SOON.has("instagramAutomation") ? " is-soon" : ""}`}>
                <div className="ic" aria-hidden="true">
                  ↻
                </div>
                <h3>Instagram Automations</h3>
                <p>
                  Spend less time on repetitive Instagram tasks. Automate parts of your creator
                  workflow and manage interactions more efficiently.
                </p>
                {COMING_SOON.has("instagramAutomation") && <SoonBadge />}
              </div>
              <div className={`ft g3${COMING_SOON.has("opportunities") ? " is-soon" : ""}`}>
                <div className="ic" aria-hidden="true">
                  ★
                </div>
                <h3>Opportunities</h3>
                <p>Discover relevant brand opportunities matched to your category and location.</p>
                {COMING_SOON.has("opportunities") && <SoonBadge />}
              </div>
            </div>
            <p className="stack-note">
              New features reach founding creators first. Grovyn keeps your money records; it does
              not move money.
            </p>
          </div>
        </section>

        {/* CREATOR WORKSPACE PREVIEW */}
        <section style={{ paddingTop: 0 }} id="preview">
          <div className="wrap split">
            <div>
              <span className="mono" style={{ color: "var(--verm)" }}>
                Your workspace
              </span>
              <h2 style={{ marginTop: 10 }}>Open Grovyn. Know what needs you today.</h2>
              <p className="lead" style={{ marginTop: 14 }}>
                Which brand needs a reply. Which Reel is due. Which payment is pending. Which
                creator wants to collaborate. Your profile, deals, money and plans sit right
                alongside.
              </p>
              <div
                className="cta-row"
                style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 22 }}
              >
                <button className="btn pri" type="button" onClick={() => openDlg("apply")}>
                  Apply for your free creator profile
                </button>
              </div>
            </div>

            <div className="wp" role="region" aria-roledescription="carousel" aria-label="Creator workspace preview">
              <div
                className="wp-viewport"
                id="wpTrack"
                ref={trackRef}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") {
                    e.preventDefault();
                    goToSlide(slideIdx + 1);
                  } else if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    goToSlide(slideIdx - 1);
                  } else if (e.key === "Home") {
                    e.preventDefault();
                    goToSlide(0);
                  } else if (e.key === "End") {
                    e.preventDefault();
                    goToSlide(WORKSPACE_SLIDES.length - 1);
                  }
                }}
                onScroll={() => {
                  const track = trackRef.current;
                  if (!track) return;
                  const i = Math.round(track.scrollLeft / (track.clientWidth || 1));
                  if (i !== slideIdx && i >= 0 && i < WORKSPACE_SLIDES.length) {
                    setSlideIdx(i);
                  }
                }}
              >
                <div className="wp-slide" aria-hidden={slideIdx !== 0}>
                  <div className="mock">
                    <span className="note">Illustration · sample</span>
                    <p className="mono wp-head">Today</p>
                    <div className="mrow">
                      <span className="w r">Overdue</span>
                      <span className="pl r">Payment</span>
                      <span>Café invoice · send reminder</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Today</span>
                      <span className="pl y">Reply</span>
                      <span>New brand enquiry · restaurant launch</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Today</span>
                      <span className="pl b">Collab</span>
                      <span>A photographer wants to shoot together</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Thu</span>
                      <span className="pl">Deliverable</span>
                      <span>Reel 2 · revision 1 of 2</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Sat</span>
                      <span className="pl g">Publish</span>
                      <span>Approved Reel goes live</span>
                    </div>
                  </div>
                </div>

                <div className="wp-slide" aria-hidden={slideIdx !== 1}>
                  <div className="mock">
                    <span className="note">Illustration · sample</span>
                    <p className="mono wp-head">Your profile</p>
                    <div className="pv-head">
                      <div className="pv-av">✱</div>
                      <div>
                        <b>Your name</b>
                        <div className="pv-sub">Food creator · Raipur</div>
                      </div>
                    </div>
                    <p style={{ fontSize: ".9rem", color: "var(--ink2)", margin: "10px 0 6px" }}>
                      Home-style recipes and street food stories.
                    </p>
                    <p className="mono" style={{ fontSize: ".64rem", margin: 0 }}>
                      Featured work
                    </p>
                    <div className="pv-work">
                      <span style={{ backgroundColor: "#FFD3C5" }}>Reel</span>
                      <span style={{ backgroundColor: "#DCE0FF" }}>Video</span>
                      <span style={{ backgroundColor: "var(--lime)" }}>Photos</span>
                    </div>
                    <div className="pv-actions">
                      <span className="pl g">Media kit PDF</span>
                      <span className="pl">Share profile</span>
                      <span className="pl b">Connect</span>
                    </div>
                  </div>
                </div>

                <div className="wp-slide" aria-hidden={slideIdx !== 2}>
                  <div className="mock">
                    <span className="note">Illustration · sample</span>
                    <p className="mono wp-head">Deals</p>
                    <div className="mrow">
                      <span className="w wide">Talking</span>
                      <span className="pl y">Follow up today</span>
                      <span>Café · menu launch</span>
                    </div>
                    <div className="mrow">
                      <span className="w wide">Negotiating</span>
                      <span className="pl b">Brief received</span>
                      <span>Hotel · weekend stay</span>
                    </div>
                    <div className="mrow">
                      <span className="w wide">Won</span>
                      <span className="pl g">2 Reels + 3 Stories</span>
                      <span>Store · festive shoot</span>
                    </div>
                    <div className="mrow">
                      <span className="w wide">Pitched</span>
                      <span className="pl">Reminder in 3 days</span>
                      <span>Fitness studio · opening</span>
                    </div>
                  </div>
                </div>

                <div className="wp-slide" aria-hidden={slideIdx !== 3}>
                  <div className="mock">
                    <span className="note">Illustration · sample</span>
                    <p className="mono wp-head">Money</p>
                    <div className="mrow">
                      <span className="w r">Overdue</span>
                      <span className="pl r">₹3,500 balance</span>
                      <span>Events company · part-paid</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Due</span>
                      <span className="pl y">₹12,000</span>
                      <span>Café · due in 5 days</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Paid</span>
                      <span className="pl g">₹4,000</span>
                      <span>Bakery · received via UPI</span>
                    </div>
                    <div className="wp-total">
                      <span>Outstanding ₹15,500</span>
                      <span>Received this month ₹4,000</span>
                    </div>
                  </div>
                </div>

                <div className="wp-slide" aria-hidden={slideIdx !== 4}>
                  <div className="mock">
                    <span className="note">Illustration · sample</span>
                    <p className="mono wp-head">Content planner</p>
                    <div className="mrow">
                      <span className="w">Mon</span>
                      <span className="pl">Idea</span>
                      <span>Monsoon recipe series</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Wed</span>
                      <span className="pl y">Drafting</span>
                      <span>Street food walk script</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Fri</span>
                      <span className="pl b">Brand</span>
                      <span>Café Reel · publish</span>
                    </div>
                    <div className="mrow">
                      <span className="w">Sat</span>
                      <span className="pl g">Scheduled</span>
                      <span>Weekend vlog</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="wp-nav">
                <button
                  className="wp-arrow"
                  type="button"
                  disabled={slideIdx === 0}
                  onClick={() => goToSlide(slideIdx - 1)}
                  aria-label="Previous slide"
                >
                  ←
                </button>
                <div className="wp-mid">
                  <span className="wp-cap" aria-hidden="true">
                    {WORKSPACE_SLIDES[slideIdx]?.title}
                  </span>
                  <div className="wp-dots" role="group" aria-label="Choose a slide">
                    {WORKSPACE_SLIDES.map((s, i) => (
                      <button
                        key={s.title}
                        type="button"
                        aria-current={i === slideIdx ? "true" : "false"}
                        aria-label={`Show slide ${i + 1}: ${s.title}`}
                        onClick={() => goToSlide(i)}
                      />
                    ))}
                  </div>
                </div>
                <button
                  className="wp-arrow"
                  type="button"
                  disabled={slideIdx === WORKSPACE_SLIDES.length - 1}
                  onClick={() => goToSlide(slideIdx + 1)}
                  aria-label="Next slide"
                >
                  →
                </button>
              </div>
              <p className="wp-fine">Preview with sample data.</p>
              <p className="sr-only" aria-live="polite">
                {slideStatus}
              </p>
            </div>
          </div>
        </section>

        {/* BRANDS */}
        <section className="brands" id="brands">
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">For brands and businesses</span>
              <h2>Find the right creators for your brand.</h2>
              <p className="lead">
                Restaurants, cafés, hotels, stores, events and agencies: browse creators by
                category, city and language, or tell us what you need and we&apos;ll suggest
                creators who fit.
              </p>
            </div>
            <div className="offer">
              <div className="oc">
                <div className="big">₹0</div>
                <h3>Browse free</h3>
                <p>See creators&apos; work, services and what each creator is open to.</p>
              </div>
              <div className="oc">
                <div className="big">1 form</div>
                <h3>Post your requirement</h3>
                <p>Tell us what you need once. Our team reviews it and suggests creators who match.</p>
              </div>
              <div className="oc">
                <div className="big">Your call</div>
                <h3>Work directly</h3>
                <p>
                  Interested creators accept your enquiry. Then you agree terms and work together
                  directly.
                </p>
              </div>
            </div>
            <div
              className="cta-row"
              style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 30 }}
            >
              <button className="btn lime" type="button" onClick={() => openDlg("brand")}>
                Post your requirement free
              </button>
              <Link className="btn" href="/creators">
                Browse creators
              </Link>
            </div>
            <p className="fine">
              Browsing and posting a requirement are free at launch. No account needed.
              Creators&apos; contact details are shared only after they accept.
            </p>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how">
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">How to join</span>
              <h2>Two minutes to apply. Your journey starts here.</h2>
            </div>
            <div className="steps">
              <div className="step">
                <h3>Apply in 2 minutes</h3>
                <p>
                  Share your name, email, category and a link to your work. You&apos;ll receive a
                  reference number.
                </p>
              </div>
              <div className="step">
                <h3>A person reviews your application</h3>
                <p>
                  Our team reviews every application before your profile goes public. This is a
                  profile review, not identity verification.
                </p>
              </div>
              <div className="step">
                <h3>Go live and get discovered</h3>
                <p>
                  Once approved, build your profile, appear in the directory, share your link and
                  start using your workspace.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FOUNDING */}
        <section className="founding">
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">Founding Creator batch</span>
              <h2>Be one of the first creators on Grovyn.</h2>
              <p className="lead" style={{ color: "var(--ink2)" }}>
                We&apos;re building with creators in Raipur, Bhilai and Durg first. Creators from
                anywhere in India can join the founding batch.
              </p>
            </div>
            <div className="fgrid">
              <div className="fcard">
                <h3>Founding Creator badge</h3>
                <p>A dated badge on your profile that shows you were here from the start.</p>
              </div>
              <div className="fcard">
                <h3>Free profile setup</h3>
                <p>We help you build your profile and media kit, in person or on a call.</p>
              </div>
              <div className="fcard">
                <h3>First access</h3>
                <p>New features reach founding creators before anyone else.</p>
              </div>
              <div className="fcard">
                <h3>Shape what we build</h3>
                <p>A direct line to the team. Your feedback decides what comes next.</p>
              </div>
            </div>
            <div
              className="cta-row"
              style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}
            >
              <button className="btn pri" type="button" onClick={() => openDlg("apply")}>
                Join the founding batch
              </button>
            </div>
          </div>
        </section>

        {/* TRUST */}
        <section>
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">Our promises</span>
              <h2>Built on trust, not tricks.</h2>
            </div>
            <div className="trust">
              <div className="tcard">
                <h3>Reviewed by a person</h3>
                <p>
                  Every application is reviewed by our team before a profile goes public.
                  That&apos;s a profile review, not identity verification or social-account
                  verification. Numbers you share are marked self-reported, with a date.
                </p>
              </div>
              <div className="tcard">
                <h3>Your data stays yours</h3>
                <p>
                  Your phone, email, invoices and deals are never public and never sold. Export
                  your records any time.
                </p>
              </div>
              <div className="tcard">
                <h3>No cut of your own work</h3>
                <p>
                  We never take a commission on deals you bring in yourself. Any future fee will be
                  shown before you agree to it.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="faq" id="faq" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="sec-head">
              <span className="mono">Questions</span>
              <h2>Seedhe sawaal. Seedhe jawaab.</h2>
            </div>
            <details>
              <summary>What is Grovyn?</summary>
              <p>
                Grovyn is a professional network and workspace for creators. You can showcase your
                work, connect with fellow creators, get discovered by brands and manage your
                collaborations, deliverables and payment records in one place. Grovyn is starting
                in Chhattisgarh and is open to creators across India.
              </p>
            </details>
            <details>
              <summary>Who can join Grovyn?</summary>
              <p>
                Creators, photographers, filmmakers, editors, musicians, artists, educators and
                other creative professionals aged 18 or over. You can join from anywhere in India,
                and creators outside India are welcome to apply. There is no minimum follower
                count.
              </p>
            </details>
            <details>
              <summary>Why is Grovyn starting in Chhattisgarh?</summary>
              <p>
                We&apos;re building the network city by city, with real creators, so it stays
                genuine and useful. Chhattisgarh is where we start, not where we stop.
              </p>
            </details>
            <details>
              <summary>Is Grovyn free?</summary>
              <p>
                Joining is free. At launch, your profile, directory listing, network and core
                workspace are free. If we add optional paid features later, prices will be shown
                clearly before you choose them.
              </p>
            </details>
            <details>
              <summary>Do I have to connect my Instagram account?</summary>
              <p>
                No. You can add your Instagram handle or any other link to your work. Grovyn never
                asks for your social media password.
              </p>
            </details>
            <details>
              <summary>Will brands see my phone number or email?</summary>
              <p>
                No. Brands and other creators never see your contact details unless you choose to
                share them, for example after accepting an enquiry.
              </p>
            </details>
            <details>
              <summary>How do brand enquiries work?</summary>
              <p>
                A brand sends a requirement. The Grovyn team reviews it, then shares it with
                creators who match. You decide whether to accept.
              </p>
            </details>
            <details>
              <summary>Does Grovyn verify my identity, followers or views?</summary>
              <p>
                Not at launch. Every application is reviewed by a person, but that is a profile
                review, not identity verification or social-account verification. Numbers you add
                are shown as self-reported, with the date you added them.
              </p>
            </details>
            <details>
              <summary>Does Grovyn handle payments between brands and creators?</summary>
              <p>
                Not at launch. Brands pay creators directly. Grovyn helps you create invoices and
                keep track of what&apos;s paid and what&apos;s due.
              </p>
            </details>
            <details>
              <summary>Is Grovyn a government or awards initiative?</summary>
              <p>
                No. Grovyn is an independent platform. It is not run by or affiliated with any
                government body, political party or awards programme.
              </p>
            </details>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="final">
          <div className="wrap">
            <h2>
              Chhattisgarh ke creators,
              <br />
              ab ek network par.
            </h2>
            <p className="lead">
              Starting in Chhattisgarh, open to creators across India. Apply for your free profile
              and join the founding batch.
            </p>
            <div className="cta-row">
              <button className="btn lime" type="button" onClick={() => openDlg("apply")}>
                Apply for your free creator profile
              </button>
              <button className="btn" type="button" onClick={() => openDlg("brand")}>
                I&apos;m a brand
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div>
            <div className="stmt">Your talent deserves to be discovered.</div>
            <p style={{ marginTop: 10, color: "var(--mut)" }}>
              A professional network and workspace for creators. Starting in Chhattisgarh, open to
              creators across India.
            </p>
          </div>
          <div className="col">
            <b>Grovyn</b>
            <a href="#network">Creator network</a>
            <a href="#everything">What you get</a>
            <a href="#brands">For brands</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="col">
            <b>Contact</b>
            <a href="mailto:contact@grovyn.in">contact@grovyn.in</a>
            <b style={{ marginTop: 10 }}>Follow Grovyn</b>
            <div className="social">
              <a
                href="https://www.linkedin.com/company/grovyn"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Grovyn on LinkedIn (opens in a new tab)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4z" />
                </svg>
                LinkedIn
              </a>
              <a
                href="https://www.instagram.com/grovyn"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Grovyn on Instagram (opens in a new tab)"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                Instagram
              </a>
              <a
                href="https://x.com/grovyn"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Grovyn on X, formerly Twitter (opens in a new tab)"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.9 2H22l-7.2 8.2L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.7-8.8L1.8 2h6.8l4.7 6.2zm-1.2 18h1.8L7.4 3.9H5.5z" />
                </svg>
                X (Twitter)
              </a>
            </div>
          </div>
          <div className="legal">
            <span>
              © {new Date().getFullYear()} Grovyn. Independent platform; not affiliated with any
              government body.
            </span>
            <span>
              <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>{" "}
              <button
                className="fstar"
                type="button"
                aria-describedby="egg2"
                aria-label="A small surprise"
                onMouseEnter={() => setEgg2Open(true)}
                onMouseLeave={() => setEgg2Open(false)}
                onFocus={() => setEgg2Open(true)}
                onBlur={() => setEgg2Open(false)}
                onClick={(e) => {
                  e.stopPropagation();
                  setEgg2Open((v) => !v);
                }}
              >
                ✱
                <span className="egg" id="egg2" role="tooltip" hidden={!egg2Open} lang="hne">
                  छत्तीसगढ़िया सबले बढ़िया!
                </span>
              </button>
            </span>
          </div>
        </div>
      </footer>

      {/* Creator application dialog */}
      <dialog
        ref={applyDlgRef}
        aria-labelledby="applyTitle"
        onClose={resetApplyIfDone}
        onClick={(e) => {
          if (e.target === applyDlgRef.current) closeDlg("apply");
        }}
      >
        <form onSubmit={handleApplySubmit} noValidate>
          <div className="mh">
            <h2 id="applyTitle">Apply for your free creator profile</h2>
            <button
              className="x"
              type="button"
              onClick={() => closeDlg("apply")}
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div className="mb">
            {!aDone && (
              <>
                <div className="prog" aria-hidden="true">
                  <span className="on" />
                  <span className={aStep === 2 ? "on" : ""} />
                </div>
                <p className="mono" style={{ marginBottom: 14 }}>
                  {aStep === 1 ? "Step 01 of 02 · About you" : "Step 02 of 02 · Your work"}
                </p>
              </>
            )}

            {aAlert && (
              <div className="alert bad" role="alert">
                {aAlert}{" "}
                {aAlert.includes("sign in") && (
                  <Link href="/login" style={{ textDecoration: "underline", fontWeight: 700 }}>
                    Sign in
                  </Link>
                )}
              </div>
            )}

            {aDone ? (
              <div>
                <div className="alert good">
                  <b>Application received. Thank you!</b>
                </div>
                {aDone.ref && (
                  <>
                    <p>Your reference:</p>
                    <div className="ref">{aDone.ref}</div>
                  </>
                )}
                <p>
                  We&apos;ve sent next steps to <b>{aDone.email}</b>. Confirm your email, and a
                  person from our team will review your application.
                </p>
                <button className="btn pri" type="button" onClick={() => closeDlg("apply")}>
                  Done
                </button>
              </div>
            ) : aStep === 1 ? (
              <div>
                <div className="field">
                  <label htmlFor="a_name">Full name</label>
                  <input
                    className="in"
                    id="a_name"
                    value={aForm.fullName}
                    onChange={(e) => setAForm((f) => ({ ...f, fullName: e.target.value }))}
                    aria-invalid={aErr.fullName ? "true" : "false"}
                    required
                  />
                  {aErr.fullName && <div className="err">{aErr.fullName}</div>}
                </div>
                <div className="field">
                  <label htmlFor="a_email">Email</label>
                  <input
                    className="in"
                    id="a_email"
                    type="email"
                    value={aForm.email}
                    onChange={(e) => setAForm((f) => ({ ...f, email: e.target.value }))}
                    aria-invalid={aErr.email ? "true" : "false"}
                    required
                  />
                  <div className="hint">
                    We&apos;ll send your reference number and next steps here. Never shown
                    publicly.
                  </div>
                  {aErr.email && <div className="err">{aErr.email}</div>}
                </div>
                <div className="field">
                  <label htmlFor="a_cat">What do you mainly create?</label>
                  <select
                    className="in"
                    id="a_cat"
                    value={aForm.category}
                    onChange={(e) => setAForm((f) => ({ ...f, category: e.target.value }))}
                    aria-invalid={aErr.category ? "true" : "false"}
                    required
                  >
                    <option value="">Choose a category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {aErr.category && <div className="err">{aErr.category}</div>}
                </div>
              </div>
            ) : (
              <div>
                <div className="two">
                  <div className="field">
                    <label htmlFor="a_loc">Where are you based?</label>
                    <select
                      className="in"
                      id="a_loc"
                      value={aForm.location}
                      onChange={(e) => setAForm((f) => ({ ...f, location: e.target.value }))}
                      aria-invalid={aErr.location ? "true" : "false"}
                      required
                    >
                      <option value="">Choose</option>
                      {locationsList.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                    {aErr.location && <div className="err">{aErr.location}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="a_city">
                      City or town <small>(optional)</small>
                    </label>
                    <input
                      className="in"
                      id="a_city"
                      value={aForm.city}
                      onChange={(e) => setAForm((f) => ({ ...f, city: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="a_ig">
                    Instagram handle <small>(or add another link below)</small>
                  </label>
                  <input
                    className="in"
                    id="a_ig"
                    placeholder="@yourhandle"
                    value={aForm.instagram}
                    onChange={(e) => setAForm((f) => ({ ...f, instagram: e.target.value }))}
                    aria-invalid={aErr.instagram ? "true" : "false"}
                  />
                  {aErr.instagram && <div className="err">{aErr.instagram}</div>}
                </div>
                <div className="field">
                  <label htmlFor="a_link">
                    Another link to your work <small>(YouTube, portfolio, website)</small>
                  </label>
                  <input
                    className="in"
                    id="a_link"
                    type="url"
                    placeholder="https://"
                    value={aForm.otherLink}
                    onChange={(e) => setAForm((f) => ({ ...f, otherLink: e.target.value }))}
                    aria-invalid={aErr.otherLink ? "true" : "false"}
                  />
                  <div className="hint">
                    We review your work, so please add at least one link. No password needed, ever.
                  </div>
                  {aErr.otherLink && <div className="err">{aErr.otherLink}</div>}
                </div>
                <div className="field">
                  <label htmlFor="a_intro">
                    A line about what you make <small>(optional)</small>
                  </label>
                  <textarea
                    className="in"
                    id="a_intro"
                    maxLength={300}
                    value={aForm.intro}
                    onChange={(e) => setAForm((f) => ({ ...f, intro: e.target.value }))}
                  />
                  <div className="hint">{aForm.intro.length}/300</div>
                </div>
                <div className="field">
                  <label htmlFor="a_phone">
                    Phone <small>(optional, never public)</small>
                  </label>
                  <input
                    className="in"
                    id="a_phone"
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={aForm.phone}
                    onChange={(e) => setAForm((f) => ({ ...f, phone: e.target.value }))}
                    aria-invalid={aErr.phone ? "true" : "false"}
                  />
                  {aErr.phone && <div className="err">{aErr.phone}</div>}
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={aForm.ageConfirmed}
                    onChange={(e) => setAForm((f) => ({ ...f, ageConfirmed: e.target.checked }))}
                  />{" "}
                  I am 18 or older.
                </label>
                {aErr.ageConfirmed && <div className="err">{aErr.ageConfirmed}</div>}
                <label className="check">
                  <input
                    type="checkbox"
                    checked={aForm.consent}
                    onChange={(e) => setAForm((f) => ({ ...f, consent: e.target.checked }))}
                  />{" "}
                  <span>
                    I agree that Grovyn may store and review my application as described in the{" "}
                    <Link href="/privacy" target="_blank">
                      privacy policy
                    </Link>
                    .
                  </span>
                </label>
                {aErr.consent && <div className="err">{aErr.consent}</div>}
                <div className="hp" aria-hidden="true">
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={aForm.website_hp}
                    onChange={(e) => setAForm((f) => ({ ...f, website_hp: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>
          {!aDone && (
            <div className="mf">
              {aStep === 2 ? (
                <button className="btn sm" type="button" onClick={() => setAStep(1)}>
                  Back
                </button>
              ) : (
                <span />
              )}
              {aStep === 1 ? (
                <button
                  className="btn pri"
                  type="button"
                  onClick={() => {
                    setAAlert(null);
                    if (validateApplyA()) setAStep(2);
                  }}
                >
                  Continue
                </button>
              ) : (
                <button className="btn pri" type="submit" disabled={aBusy}>
                  {aBusy ? "Submitting…" : "Submit application"}
                </button>
              )}
            </div>
          )}
        </form>
      </dialog>

      {/* Brand requirement dialog */}
      <dialog
        ref={brandDlgRef}
        aria-labelledby="brandTitle"
        onClose={resetBrandIfDone}
        onClick={(e) => {
          if (e.target === brandDlgRef.current) closeDlg("brand");
        }}
      >
        <form onSubmit={handleBrandSubmit} noValidate>
          <div className="mh">
            <h2 id="brandTitle">Post your requirement</h2>
            <button
              className="x"
              type="button"
              onClick={() => closeDlg("brand")}
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div className="mb">
            <p style={{ color: "var(--ink2)" }}>
              Free at launch. Tell us what you need. Our team reviews it and shares it with creators
              who match. They choose whether to accept.
            </p>
            {bAlert && (
              <div className="alert bad" role="alert">
                {bAlert}
              </div>
            )}

            {bDone ? (
              <div>
                <div className="alert good">
                  <b>Requirement received.</b>
                </div>
                {bDone.ref && (
                  <>
                    <p>Your reference:</p>
                    <div className="ref">{bDone.ref}</div>
                  </>
                )}
                <p>
                  Our team will review it and reply to <b>{bDone.email}</b>. Creators who match
                  decide whether to accept, and contact details are shared once they do.
                </p>
                <button className="btn pri" type="button" onClick={() => closeDlg("brand")}>
                  Done
                </button>
              </div>
            ) : (
              <div>
                <div className="two">
                  <div className="field">
                    <label htmlFor="b_name">Your name</label>
                    <input
                      className="in"
                      id="b_name"
                      value={bForm.name}
                      onChange={(e) => setBForm((f) => ({ ...f, name: e.target.value }))}
                      aria-invalid={bErr.name ? "true" : "false"}
                      required
                    />
                    {bErr.name && <div className="err">{bErr.name}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_company">Business or brand</label>
                    <input
                      className="in"
                      id="b_company"
                      value={bForm.company}
                      onChange={(e) => setBForm((f) => ({ ...f, company: e.target.value }))}
                      aria-invalid={bErr.company ? "true" : "false"}
                      required
                    />
                    {bErr.company && <div className="err">{bErr.company}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_email">Work email</label>
                    <input
                      className="in"
                      id="b_email"
                      type="email"
                      value={bForm.email}
                      onChange={(e) => setBForm((f) => ({ ...f, email: e.target.value }))}
                      aria-invalid={bErr.email ? "true" : "false"}
                      required
                    />
                    {bErr.email && <div className="err">{bErr.email}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_phone">
                      Phone <small>(optional)</small>
                    </label>
                    <input
                      className="in"
                      id="b_phone"
                      type="tel"
                      value={bForm.phone}
                      onChange={(e) => setBForm((f) => ({ ...f, phone: e.target.value }))}
                      aria-invalid={bErr.phone ? "true" : "false"}
                    />
                    {bErr.phone && <div className="err">{bErr.phone}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_web">
                      Website or Instagram <small>(optional)</small>
                    </label>
                    <input
                      className="in"
                      id="b_web"
                      placeholder="https:// or @handle"
                      value={bForm.website}
                      onChange={(e) => setBForm((f) => ({ ...f, website: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="b_city">City</label>
                    <input
                      className="in"
                      id="b_city"
                      value={bForm.city}
                      onChange={(e) => setBForm((f) => ({ ...f, city: e.target.value }))}
                      aria-invalid={bErr.city ? "true" : "false"}
                      required
                    />
                    {bErr.city && <div className="err">{bErr.city}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_ind">Your industry</label>
                    <select
                      className="in"
                      id="b_ind"
                      value={bForm.industry}
                      onChange={(e) => setBForm((f) => ({ ...f, industry: e.target.value }))}
                      aria-invalid={bErr.industry ? "true" : "false"}
                      required
                    >
                      <option value="">Choose</option>
                      {INDUSTRIES.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                    {bErr.industry && <div className="err">{bErr.industry}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_cat">Creators you need</label>
                    <select
                      className="in"
                      id="b_cat"
                      value={bForm.creatorCategory}
                      onChange={(e) =>
                        setBForm((f) => ({ ...f, creatorCategory: e.target.value }))
                      }
                      aria-invalid={bErr.creatorCategory ? "true" : "false"}
                      required
                    >
                      <option value="">Choose</option>
                      {[...CATEGORIES, "Not sure, please suggest"].map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                    {bErr.creatorCategory && <div className="err">{bErr.creatorCategory}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_budget">Budget</label>
                    <select
                      className="in"
                      id="b_budget"
                      value={bForm.budget}
                      onChange={(e) => setBForm((f) => ({ ...f, budget: e.target.value }))}
                      aria-invalid={bErr.budget ? "true" : "false"}
                      required
                    >
                      <option value="">Choose</option>
                      {BUDGETS.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                    {bErr.budget && <div className="err">{bErr.budget}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="b_time">When</label>
                    <select
                      className="in"
                      id="b_time"
                      value={bForm.timeline}
                      onChange={(e) => setBForm((f) => ({ ...f, timeline: e.target.value }))}
                      aria-invalid={bErr.timeline ? "true" : "false"}
                      required
                    >
                      <option value="">Choose</option>
                      {TIMELINES.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                    {bErr.timeline && <div className="err">{bErr.timeline}</div>}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="b_msg">What do you need?</label>
                  <textarea
                    className="in"
                    id="b_msg"
                    maxLength={1500}
                    placeholder="e.g. 2 Reels showing our new menu, shot at our Raipur outlet."
                    value={bForm.message}
                    onChange={(e) => setBForm((f) => ({ ...f, message: e.target.value }))}
                    aria-invalid={bErr.message ? "true" : "false"}
                    required
                  />
                  {bErr.message && <div className="err">{bErr.message}</div>}
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={bForm.consent}
                    onChange={(e) => setBForm((f) => ({ ...f, consent: e.target.checked }))}
                  />{" "}
                  I agree that Grovyn may contact me about this requirement and share it with
                  suitable creators.
                </label>
                {bErr.consent && <div className="err">{bErr.consent}</div>}
                <div className="hp" aria-hidden="true">
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={bForm.website_hp}
                    onChange={(e) => setBForm((f) => ({ ...f, website_hp: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>
          {!bDone && (
            <div className="mf">
              <span className="fine" style={{ margin: 0 }}>
                No account needed.
              </span>
              <button className="btn pri" type="submit" disabled={bBusy}>
                {bBusy ? "Sending…" : "Send requirement"}
              </button>
            </div>
          )}
        </form>
      </dialog>
    </div>
  );
}
