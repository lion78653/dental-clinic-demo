import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useClinic } from '../context/ClinicContext';
import { Star, MapPin, Phone, MessageCircle, Calendar, Instagram, Linkedin, Facebook, Youtube, Award, Heart, CheckCircle2 } from 'lucide-react';

const SOCIAL_ICON_MAP = { Instagram, Facebook, LinkedIn: Linkedin, YouTube: Youtube };

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;

export const DoctorProfile = () => {
  const { clinicInfo } = useClinic();
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`${API}/testimonials`);
        if (res.data) setReviews(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingReviews(false);
      }
    };
    fetchReviews();
  }, []);

  return (
    <div className="space-y-16 pb-16" data-testid="doctor-profile-page">
      
      {/* Header Profile Section */}
      <section className="bg-white border-b border-[#E8E4DA] py-12 sm:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Photo & Badges */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative rounded-3xl overflow-hidden shadow-xl aspect-[4/5] bg-[#EAE7DF] border-4 border-white max-w-sm mx-auto lg:max-w-none">
                <img
                  src="https://images.unsplash.com/photo-1667133295352-ef4c83620e8e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85"
                  alt={`${clinicInfo?.doctor_name || 'Our Dentist'} - Dentist`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm p-3.5 rounded-2xl shadow border border-white/60 text-center">
                  <p className="font-serif font-bold text-base text-[#1F2937]">{clinicInfo?.doctor_name || 'Our Dentist'}</p>
                  <p className="text-xs text-[#6B7280]">{clinicInfo?.doctor_title || 'Owner & Head Dentist'} • {clinicInfo?.name || 'Your Clinic'}</p>
                </div>
              </div>

              {/* Social links */}
              <div className="flex items-center justify-center gap-3 pt-2">
                {(clinicInfo?.social_links || [])
                  .filter((link) => link.url && link.url.trim())
                  .map((link) => {
                    const IconComponent = SOCIAL_ICON_MAP[link.platform];
                    if (!IconComponent) return null;
                    return (
                      <a
                        key={link.platform}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`doctor-${link.platform.toLowerCase()}`}
                        className="inline-flex items-center gap-2 bg-[#FAF8F4] border border-[#D5CFBF] hover:bg-[#EFECE4] text-[#1F2937] px-4 py-2 rounded-xl text-xs font-semibold transition-all"
                      >
                        <IconComponent className="w-4 h-4" />
                        <span>{link.platform}</span>
                      </a>
                    );
                  })}
              </div>
            </div>

            {/* Right Information */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 bg-[#E8EFEA] text-[#2F5243] px-3.5 py-1 rounded-full text-xs font-bold">
                  <span>{clinicInfo?.doctor_title || 'Owner & Head Dentist'}</span>
                </div>
                <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
                  {clinicInfo?.doctor_name || 'Our Dentist'}
                </h1>
                <p className="text-sm font-semibold text-[#6B7280] tracking-wide uppercase">
                  {clinicInfo?.name || 'Your Dental Clinic'} • Dental Clinic in {clinicInfo?.area || 'Your Area'}
                </p>
              </div>

              <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
                {clinicInfo?.doctor_bio || 'Our dentist is dedicated to delivering thoughtful, gentle, and modern dental treatments. The clinic is designed to ensure patients feel heard, comfortable, and well-cared for.'}
              </p>

              <div className="bg-[#FAF8F4] rounded-2xl p-6 border border-[#E8E4DA] space-y-3">
                <h2 className="font-serif text-lg font-bold text-[#1F2937]">Patient-Centric Dental Care</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-[#4B5563]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                    <span>Gentle Root Canal Therapy</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                    <span>Clear Aligners & Orthodontics</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                    <span>Pain-free Teeth Cleanings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                    <span>Smile Designing & Whitening</span>
                  </div>
                </div>
              </div>

              {/* CTAs */}
              <div className="pt-2 flex flex-col sm:flex-row gap-3.5">
                <Link
                  to="/book-appointment"
                  data-testid="doctor-book-btn"
                  className="inline-flex items-center justify-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-7 py-3.5 rounded-xl font-semibold text-sm shadow-sm transition-all"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Book Visit</span>
                </Link>

                <a
                  href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20consult%20at%20the%20clinic.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="doctor-whatsapp-btn"
                  className="inline-flex items-center justify-center gap-2 bg-[#25D366]/10 border border-[#25D366]/40 text-[#128C7E] px-5 py-3.5 rounded-xl font-semibold text-sm transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>Consult via WhatsApp</span>
                </a>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Patient Reviews for the Dentist (pulled live from Admin CMS testimonials) */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-2">
          <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">Patient Reviews</span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
            What Patients Say About {clinicInfo?.doctor_name || 'Our Dentist'}
          </h2>
        </div>

        {loadingReviews ? (
          <div className="text-center py-10">
            <div className="w-6 h-6 border-4 border-[#4A6B5D] border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-[#E8E4DA] text-center text-sm text-[#6B7280]">
            No patient reviews added yet. Add some from the Testimonials tab in the Admin Dashboard.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.slice(0, 4).map((r) => (
              <div key={r.id} className="bg-white rounded-2xl p-6 border border-[#E8E4DA] space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-[#EAB308]">
                    {[...Array(r.rating || 5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                  </div>
                  <span className="text-xs font-semibold text-[#4A6B5D] bg-[#E8EFEA] px-2.5 py-1 rounded-md">
                    {r.treatment_tag}
                  </span>
                </div>
                <p className="text-sm text-[#4B5563] italic leading-relaxed">
                  "{r.review_text}"
                </p>
                <p className="text-xs font-bold text-[#1F2937] pt-2 border-t border-[#E8E4DA]">— {r.author_name}</p>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
