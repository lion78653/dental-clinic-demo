import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useClinic } from "../context/ClinicContext";
import axios from "axios";
import {
  Star,
  Shield,
  Sparkles,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  UserCheck,
  HeartHandshake,
  CalendarCheck,
  Award,
  Stethoscope,
  Search,
} from "lucide-react";
import { formatHoursGroups } from "../lib/hours";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
const API = `${BACKEND_URL}/api`;

export const Home = () => {
  const { clinicInfo, treatments, schedule } = useClinic();
  const [testimonials, setTestimonials] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");

  useEffect(() => {
    const fetchHomeExtras = async () => {
      try {
        const [revRes, galRes] = await Promise.all([
          axios.get(`${API}/testimonials`),
          axios.get(`${API}/gallery`),
        ]);
        if (revRes.data) setTestimonials(revRes.data);
        if (galRes.data) setGallery(galRes.data.slice(0, 4));
      } catch (e) {
        console.error(e);
      }
    };
    fetchHomeExtras();
  }, []);

  const featuredTreatments = treatments
    .filter((t) => t.is_featured)
    .slice(0, 8);
  const categories = [
    "All",
    "Preventive & Diagnostic",
    "Restorative & General Dentistry",
    "Cosmetic & Smile Enhancement",
    "Orthodontics & Aligners",
  ];

  const filteredTreatments =
    activeCategory === "All"
      ? featuredTreatments
      : treatments.filter((t) => t.category === activeCategory).slice(0, 8);

  return (
    <div
      className="space-y-4 sm:space-y-8 pb-12"
      data-testid="homepage-container"
    >
      {/* 1. HERO SECTION */}
      <section
        className="relative pt-6 sm:pt-10 pb-12 sm:pb-12 overflow-hidden"
        data-testid="hero-section"
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-start">
            {/* Hero Left Content */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-6">
              {/* Trust Pill */}
              <a
                href={
                  clinicInfo?.google_maps_url ||
                  "https://www.google.com/maps/search/?api=1&query=Your+Dental+Clinic"
                }
                target="_blank"
                rel="noopener noreferrer"
                data-testid="hero-google-rating-link"
                className="inline-flex items-center gap-2.5 bg-[#E8EFEA] hover:bg-[#D8E6DE] border border-[#C6DDD1] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#2F5243] shadow-sm transition-all group"
              >
                <span className="flex items-center text-[#EAB308]">
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                  <Star className="w-4 h-4 fill-current" />
                </span>
                <span>
                  {clinicInfo?.rating || 5.0} / 5 from{" "}
                  {clinicInfo?.review_count ?? 24} Google Reviews{" "}
                  <span className="text-[#4A6B5D] group-hover:underline">
                    ↗
                  </span>
                </span>
              </a>

              {/* Main Headline */}
              <div className="space-y-3">
                <p className="text-xs sm:text-sm uppercase tracking-widest font-bold text-[#4A6B5D]">
                  {clinicInfo?.name || "Your Dental Clinic"} •{" "}
                  {clinicInfo?.area || "Your Area"}
                </p>
                <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-[#1F2937] leading-[1.15] tracking-tight">
                  {clinicInfo?.hero_headline ||
                    "Gentle, Modern Dental Care Tailored To Your Smile"}
                </h1>
              </div>

              {/* Highlights Checklist */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E8E4DA] text-xs sm:text-sm text-[#4B5563]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                  <span>Transparent Advice</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                  <span>Gentle & Pain-free</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                  <span>High Hygiene Standards</span>
                </div>
              </div>
            </div>

            {/* Hero Right Visuals */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Main Hero Card with High-Res Clinic Imagery */}
                <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white aspect-[4/5] lg:aspect-[3/2] bg-[#EFECE4]">
                  <img
                    src="https://images.unsplash.com/photo-1762625570087-6d98fca29531?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjBkZW50YWwlMjBjbGluaWMlMjBpbnRlcmlvciUyMHJlY2VwdGlvbnxlbnwwfHx8fDE3ODgxNzU3NDN8MA&ixlib=rb-4.1.0&q=85"
                    alt="Clinic Reception"
                    className="w-full h-full object-cover"
                  />

                  {/* Subtle Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></div>

                  {/* Bottom Float on Image */}
                  <div className="absolute bottom-4 left-4 right-4 p-4 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-white/50 text-[#1F2937]">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-serif font-bold text-base text-[#1F2937]">
                          {clinicInfo?.doctor_name || "Our Dentist"}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {clinicInfo?.doctor_title || "Owner & Head Dentist"} •{" "}
                          {clinicInfo?.name || "Your Clinic"}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#4A6B5D] bg-[#E8EFEA] px-2.5 py-1 rounded-full">
                        {clinicInfo?.area || "Your Area"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Floating Floating Rating Tag */}
                <div className="absolute -top-4 -left-4 sm:-left-6 bg-white p-3.5 rounded-2xl shadow-xl border border-[#E8E4DA] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#4A6B5D] text-white flex items-center justify-center font-bold">
                    ★
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#1F2937]">
                      {clinicInfo?.rating || 5.0} / 5 Rating
                    </div>
                    <div className="text-xs text-[#6B7280]">
                      {clinicInfo?.review_count ?? 24} Verified Reviews
                    </div>
                  </div>
                </div>

                {/* Floating Location Badge */}
                <div className="absolute -bottom-4 -right-4 sm:-right-6 bg-white py-2.5 px-4 rounded-2xl shadow-xl border border-[#E8E4DA] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#4A6B5D]" />
                  <span className="text-xs font-bold text-[#1F2937]">
                    {clinicInfo?.area || "Your Area"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. VERIFIED TRUST STATS STRIP */}
      <section
        className="bg-white border-y border-[#E8E4DA] py-8 sm:py-10"
        data-testid="trust-metrics-section"
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="space-y-1 p-3">
              <div className="font-serif text-3xl sm:text-4xl font-bold text-[#4A6B5D]">
                {clinicInfo?.rating || 5.0} ★
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                Patient Rating
              </div>
              <div className="text-xs text-[#6B7280]">
                From {clinicInfo?.review_count ?? 24} Patient Reviews
              </div>
            </div>

            <div className="space-y-1 p-3 border-l border-[#E8E4DA]">
              <div className="font-serif text-3xl sm:text-4xl font-bold text-[#4A6B5D]">
                22+
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                Dental Treatments
              </div>
              <div className="text-xs text-[#6B7280]">
                Preventive, Cosmetic, Kids & Aligners
              </div>
            </div>

            <div className="space-y-1 p-3 border-l md:border-l border-[#E8E4DA]">
              <div className="font-serif text-3xl sm:text-4xl font-bold text-[#4A6B5D]">
                100%
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                Patient Comfort
              </div>
              <div className="text-xs text-[#6B7280]">
                Gentle & Attentive Care
              </div>
            </div>

            <div className="space-y-1 p-3 border-l border-[#E8E4DA]">
              <div className="font-serif text-3xl sm:text-4xl font-bold text-[#4A6B5D]">
                {(clinicInfo?.area || "Your Area").split(",")[0]}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                {clinicInfo?.area || "Your Area"}
              </div>
              <div className="text-xs text-[#6B7280]">
                Convenient Ground Access
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ABOUT THE CLINIC & DR. DISHA OSWAL INTRO */}
      <section
        className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
        data-testid="about-intro-section"
      >
        <div className="bg-[#FAF8F4] rounded-3xl p-6 sm:p-10 lg:p-12 border border-[#E8E4DA] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">
                About {clinicInfo?.name || "Our Clinic"}
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#1F2937] leading-tight">
                A Calm, Modern Dental Sanctuary in{" "}
                {(clinicInfo?.area || "Your Area").split(",")[0]}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              At{" "}
              <strong className="font-semibold text-[#1F2937]">
                {clinicInfo?.name || "our clinic"}
              </strong>
              , we believe dental visits should feel comfortable, stress-free,
              and empowering. Under the leadership of{" "}
              <strong className="font-semibold text-[#1F2937]">
                {clinicInfo?.doctor_name || "our dentist"}
              </strong>
              , our practice is built on honest consultations, meticulous
              hygiene, and gentle techniques.
            </p>

            <div className="space-y-3 text-sm text-[#374151]">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#E8EFEA] text-[#4A6B5D] flex items-center justify-center flex-shrink-0 mt-0.5 font-bold text-xs">
                  ✓
                </div>
                <p>
                  <strong className="font-semibold text-[#1F2937]">
                    Patient-First Philosophy:
                  </strong>{" "}
                  We explain all options clearly with zero pressure.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#E8EFEA] text-[#4A6B5D] flex items-center justify-center flex-shrink-0 mt-0.5 font-bold text-xs">
                  ✓
                </div>
                <p>
                  <strong className="font-semibold text-[#1F2937]">
                    Strict Sterilization & Hygiene:
                  </strong>{" "}
                  Medical-grade infection control protocols for total peace of
                  mind.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#E8EFEA] text-[#4A6B5D] flex items-center justify-center flex-shrink-0 mt-0.5 font-bold text-xs">
                  ✓
                </div>
                <p>
                  <strong className="font-semibold text-[#1F2937]">
                    Complete Dental Services:
                  </strong>{" "}
                  From regular check-ups to root canals, clear aligners, and
                  smile design.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/about"
                data-testid="about-learn-more-btn"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#4A6B5D] hover:text-[#3B574B] group"
              >
                <span>Learn More About Our Clinic</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/dentist-profile"
                data-testid="about-doctor-profile-btn"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1F2937] hover:text-[#4A6B5D] group border-l border-[#D5CFBF] pl-4"
              >
                <span>Meet {clinicInfo?.doctor_name || "Our Dentist"}</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden shadow-md aspect-square bg-[#EAE7DF]">
                <img
                  src="https://images.unsplash.com/photo-1667133295352-ef4c83620e8e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85"
                  alt="Dental Consultation"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-4 rounded-2xl bg-white border border-[#E8E4DA] shadow-sm">
                <p className="font-serif font-bold text-lg text-[#1F2937]">
                  Modern Comfort
                </p>
                <p className="text-xs text-[#6B7280]">
                  Ergonomic operatories and relaxing environment.
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-6">
              <div className="p-4 rounded-2xl bg-[#4A6B5D] text-white shadow-sm">
                <p className="font-serif font-bold text-lg">
                  {clinicInfo?.area || "Your Area"}
                </p>
                <p className="text-xs text-[#D8E6DF]">
                  {clinicInfo?.address
                    ? clinicInfo.address.split(",").slice(0, 2).join(",")
                    : "Clinic Address"}
                </p>
              </div>
              <div className="rounded-2xl overflow-hidden shadow-md aspect-square bg-[#EAE7DF]">
                <img
                  src="https://images.unsplash.com/photo-1667133295315-820bb6481730?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85"
                  alt="Modern Dental Operatory"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURED TREATMENTS DIRECTORY */}
      <section
        className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
        data-testid="featured-treatments-section"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">
              Comprehensive Dental Services
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#1F2937]">
              Verified Treatments at {clinicInfo?.name || "Our Clinic"}
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280] max-w-xl">
              From routine wellness hygiene to specialized root canal therapies,
              clear aligners, and cosmetic smile designs.
            </p>
          </div>

          <Link
            to="/treatments"
            data-testid="view-all-treatments-top-btn"
            className="inline-flex items-center gap-2 bg-white border border-[#D5CFBF] hover:bg-[#F3F0E6] text-[#1F2937] px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all self-start md:self-auto"
          >
            <span>View All 22+ Treatments</span>
            <ArrowRight className="w-4 h-4 text-[#4A6B5D]" />
          </Link>
        </div>

        {/* Category Filters */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none"
          data-testid="treatment-category-pills"
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all ${
                activeCategory === cat
                  ? "bg-[#4A6B5D] text-white shadow-sm"
                  : "bg-white border border-[#E8E4DA] text-[#4B5563] hover:bg-[#F3F0E6]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Treatments Grid */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          data-testid="treatments-grid"
        >
          {filteredTreatments.map((treatment) => (
            <div
              key={treatment.id}
              data-testid={`treatment-card-${treatment.slug}`}
              className="bg-white rounded-2xl overflow-hidden border border-[#E8E4DA] hover:border-[#4A6B5D]/40 hover:shadow-lg transition-all duration-300 flex flex-col group"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-[#EFECE4]">
                <img
                  src={treatment.image_url}
                  alt={treatment.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-[#4A6B5D] text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                  {treatment.category.split("&")[0].trim()}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="font-serif text-lg font-bold text-[#1F2937] group-hover:text-[#4A6B5D] transition-colors">
                    {treatment.name}
                  </h3>
                  <p className="text-xs text-[#6B7280] line-clamp-2 leading-relaxed">
                    {treatment.short_description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F0ECE1] flex items-center justify-between gap-2">
                  <Link
                    to={`/treatments/${treatment.slug}`}
                    data-testid={`treatment-learn-more-${treatment.slug}`}
                    className="text-xs font-semibold text-[#4B5563] hover:text-[#1F2937] transition-colors"
                  >
                    Learn Details
                  </Link>
                  <Link
                    to={`/book-appointment?treatment=${encodeURIComponent(treatment.name)}`}
                    data-testid={`treatment-book-${treatment.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#4A6B5D] bg-[#E8EFEA] hover:bg-[#D7E6DD] px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <span>Book Slot</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. GENUINE GOOGLE REVIEWS SECTION */}
      <section
        className="bg-white border-y border-[#E8E4DA] py-16"
        data-testid="testimonials-section"
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <a
              href={
                clinicInfo?.google_maps_url ||
                "https://www.google.com/maps/search/?api=1&query=Your+Dental+Clinic"
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#E8EFEA] hover:bg-[#D7E6DD] text-[#2F5243] px-4 py-1.5 rounded-full text-xs font-bold transition-all"
            >
              <span>Google Verified Reviews (5.0 ★) ↗</span>
            </a>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#1F2937]">
              Real Feedback From Our Patients
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280]">
              Rated {clinicInfo?.rating || 5.0} / 5 across{" "}
              {clinicInfo?.review_count ?? 24} genuine Google reviews for root
              canals, painless fillings, teeth cleaning, and compassionate
              dental care.
            </p>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            data-testid="testimonials-grid"
          >
            {testimonials.map((review) => (
              <div
                key={review.id}
                data-testid={`testimonial-card-${review.id}`}
                className="bg-[#FAF8F4] rounded-2xl p-6 border border-[#E8E4DA] flex flex-col justify-between space-y-4 shadow-sm hover:shadow transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-[#EAB308]">
                      {[...Array(review.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-[#4A6B5D] bg-[#E8EFEA] px-2 py-0.5 rounded-md">
                      {review.treatment_tag || "Dental Care"}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#4B5563] italic leading-relaxed">
                    "{review.review_text}"
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E8E4DA] flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#1F2937]">
                      {review.author_name}
                    </p>
                    <p className="text-[#6B7280]">{review.date}</p>
                  </div>
                  {/*<span className="text-[10px] text-[#6B7280] font-medium">Google</span>*/}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/testimonials"
              data-testid="view-all-testimonials-btn"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#4A6B5D] hover:text-[#3B574B] group"
            >
              <span>Read Full Patient Stories & Reviews</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <a
              href={
                clinicInfo?.google_maps_url ||
                "https://www.google.com/maps/search/?api=1&query=Your+Dental+Clinic"
              }
              target="_blank"
              rel="noopener noreferrer"
              data-testid="home-view-google-reviews-btn"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F2937] bg-[#FAF8F4] border border-[#D5CFBF] hover:bg-[#EFECE4] px-4 py-2 rounded-xl transition-all"
            >
              <span>
                Open on Google Maps ({clinicInfo?.review_count ?? 24} Reviews) ↗
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* 6. GALLERY PREVIEW */}
      <section
        className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
        data-testid="gallery-preview-section"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">
              Inside The Clinic
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#1F2937]">
              {clinicInfo?.name || "Our Clinic"} Atmosphere
            </h2>
            <p className="text-sm text-[#6B7280]">
              Designed to feel serene, modern, and reassuring from the moment
              you step in.
            </p>
          </div>
          <Link
            to="/gallery"
            data-testid="view-gallery-btn"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#4A6B5D] hover:underline"
          >
            <span>View Full Photo Gallery</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
          data-testid="gallery-grid-preview"
        >
          {gallery.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-[#EAE7DF] border border-[#E8E4DA] shadow-sm"
            >
              <img
                src={item.image_url}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <span className="text-white text-xs font-semibold">
                  {item.title}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. LOCATION & DIRECTIONS SECTION */}
      <section
        className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
        data-testid="location-section"
      >
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E4DA] shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">
                Visit Our Clinic
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Convenient Location in {clinicInfo?.area || "Your Area"}
              </h2>
            </div>

            <div className="space-y-4 text-sm text-[#374151]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#4A6B5D] flex-shrink-0 mt-1" />
                <div>
                  <p className="font-bold text-[#1F2937]">
                    {clinicInfo?.name || "Your Dental Clinic"}
                  </p>
                  <p className="text-xs sm:text-sm text-[#4B5563]">
                    {clinicInfo?.address ||
                      "[Clinic Address Line, Area, City, State PIN, Country]"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-[#4A6B5D] flex-shrink-0" />
                <div>
                  <p className="text-xs text-[#6B7280]">
                    Call for Inquiries & Directions
                  </p>
                  <a
                    href={`tel:${clinicInfo?.phone?.replace(/\s+/g, "") || "0000000000"}`}
                    className="font-bold text-[#1F2937] hover:text-[#4A6B5D]"
                  >
                    {clinicInfo?.phone || "+00 00000 00000"}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#4A6B5D] flex-shrink-0" />
                <div>
                  <p className="text-xs text-[#6B7280]">
                    Clinic Hours (Configurable Demo)
                  </p>
                  {formatHoursGroups(schedule).map((g) => (
                    <p key={g.label} className="font-semibold text-[#1F2937]">
                      {g.label}: {g.hours}
                    </p>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={
                    clinicInfo?.google_maps_url ||
                    "https://maps.google.com/?q=Your+Dental+Clinic"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="get-directions-btn"
                  className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-sm transition-all"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Get Directions on Google Maps</span>
                </a>

                <Link
                  to="/contact"
                  data-testid="contact-page-btn"
                  className="inline-flex items-center gap-2 border border-[#D5CFBF] bg-[#FAF8F4] hover:bg-[#EFECE4] text-[#1F2937] px-5 py-3 rounded-xl text-sm font-semibold transition-all"
                >
                  <span>Contact Page</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#E8E4DA] shadow-inner h-[320px] sm:h-[380px] bg-[#EAE7DF]">
              <iframe
                title="Clinic Location Map"
                src={
                  clinicInfo?.google_maps_embed ||
                  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3784.4!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sYour%20Dental%20Clinic!5e0!3m2!1sen!2sus!4v1710000000000!5m2!1sen!2sus"
                }
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FINAL APPOINTMENT ACTION BANNER */}
      <section
        className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
        data-testid="final-cta-section"
      >
        <div className="bg-[#4A6B5D] text-white rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-xl relative overflow-hidden">
          <div className="max-w-2xl mx-auto space-y-3 relative z-10">
            <span className="text-xs uppercase font-bold tracking-widest text-[#D4E8DC]">
              Ready for gentle, modern dental care?
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight">
              Book Your Appointment with{" "}
              {clinicInfo?.doctor_name || "Our Dentist"}
            </h2>
            <p className="text-sm sm:text-base text-[#D4E8DC] leading-relaxed">
              Select your preferred treatment, pick an available slot, and
              submit your request in less than 2 minutes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10 pt-2">
            <Link
              to="/book-appointment"
              data-testid="final-book-cta-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white text-[#2B453A] hover:bg-[#F3F0E6] px-8 py-4 rounded-xl font-bold text-base shadow-lg transition-all active:scale-95"
            >
              <CalendarCheck className="w-5 h-5 text-[#4A6B5D]" />
              <span>Book Appointment Now</span>
            </Link>

            <a
              href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20book%20an%20appointment.`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="final-whatsapp-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#365347] border border-[#5C8170] hover:bg-[#2D453B] text-white px-7 py-4 rounded-xl font-semibold text-base transition-all"
            >
              <MessageCircle className="w-5 h-5 text-[#25D366]" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          <p className="text-xs text-[#B8D4C5] relative z-10 pt-2">
            {clinicInfo?.address || "[Clinic Address]"} • Phone:{" "}
            {clinicInfo?.phone || "+00 00000 00000"}
          </p>
        </div>
      </section>
    </div>
  );
};
