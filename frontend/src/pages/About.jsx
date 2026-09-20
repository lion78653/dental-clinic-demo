import React from 'react';
import { Link } from 'react-router-dom';
import { useClinic } from '../context/ClinicContext';
import { ShieldCheck, Heart, Sparkles, CheckCircle2, MapPin, Phone, MessageCircle, ArrowRight } from 'lucide-react';

export const About = () => {
  const { clinicInfo } = useClinic();

  return (
    <div className="space-y-16 pb-16" data-testid="about-page">
      
      {/* Header Banner */}
      <section className="bg-white border-b border-[#E8E4DA] py-12 sm:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">About The Clinic</span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
              {clinicInfo?.name || 'Your Dental Clinic'}
            </h1>
            <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
              A modern dental practice based in {clinicInfo?.area || 'your neighbourhood'}, dedicated to providing warm, gentle, and transparent oral healthcare for every patient.
            </p>
          </div>
        </div>
      </section>

      {/* Main Philosophy Section */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">Our Practice Philosophy</span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Compassionate Dental Care Without Stress
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              At {clinicInfo?.name || 'our clinic'}, we understand that visiting the dentist can make people feel anxious. Our clinic was created to provide a calm, reassuring space where your comfort comes first.
            </p>

            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Under <strong className="font-semibold text-[#1F2937]">{clinicInfo?.doctor_name || 'our dentist'}</strong>, we prioritize conservative, evidence-based treatments. We take time to explain each procedure clearly, listen to your concerns, and tailor solutions specifically to your oral health and aesthetic goals.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#4A6B5D] flex-shrink-0 mt-0.5" />
                <span className="text-sm text-[#374151]">
                  <strong className="font-semibold text-[#1F2937]">Gentle Techniques:</strong> Minimizing discomfort during every treatment, from cleanings to root canals.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#4A6B5D] flex-shrink-0 mt-0.5" />
                <span className="text-sm text-[#374151]">
                  <strong className="font-semibold text-[#1F2937]">Transparent Discussions:</strong> Honest advice with no unnecessary procedures recommended.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#4A6B5D] flex-shrink-0 mt-0.5" />
                <span className="text-sm text-[#374151]">
                  <strong className="font-semibold text-[#1F2937]">Uncompromising Hygiene:</strong> Autoclave sterilization and hospital-grade clean protocols.
                </span>
              </div>
            </div>

            <div className="pt-4 flex items-center gap-4">
              <Link
                to="/book-appointment"
                data-testid="about-book-cta"
                className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-6 py-3 rounded-xl font-semibold text-sm shadow-sm transition-all"
              >
                <span>Book a Consultation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/dentist-profile"
                className="text-sm font-semibold text-[#4A6B5D] hover:underline"
              >
                About {clinicInfo?.doctor_name || 'Our Dentist'} →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="rounded-3xl overflow-hidden shadow-md bg-[#EAE7DF] aspect-[3/4]">
              <img
                src="https://images.unsplash.com/photo-1762625570087-6d98fca29531?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjBkZW50YWwlMjBjbGluaWMlMjBpbnRlcmlvciUyMHJlY2VwdGlvbnxlbnwwfHx8fDE3ODgxNzU3NDN8MA&ixlib=rb-4.1.0&q=85"
                alt="Clinic Reception"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-4 pt-8">
              <div className="rounded-3xl overflow-hidden shadow-md bg-[#EAE7DF] aspect-[3/4]">
                <img
                  src="https://images.unsplash.com/photo-1667133295315-820bb6481730?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85"
                  alt="Modern Dental Operatory"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Verified Clinic Details Strip */}
      <section className="bg-white border-y border-[#E8E4DA] py-12">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
            <div className="space-y-2 p-4">
              <h3 className="font-serif text-lg font-bold text-[#1F2937]">Clinic Location</h3>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                {clinicInfo?.address || '[Clinic Address Line, Area, City, State PIN, Country]'}
              </p>
            </div>
            <div className="space-y-2 p-4 md:border-l border-[#E8E4DA]">
              <h3 className="font-serif text-lg font-bold text-[#1F2937]">Google Verification</h3>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                Rated <strong className="text-[#1F2937]">{clinicInfo?.rating || 5.0} out of 5 stars</strong> across {clinicInfo?.review_count ?? 24} verified patient reviews on Google Maps.
              </p>
            </div>
            <div className="space-y-2 p-4 md:border-l border-[#E8E4DA]">
              <h3 className="font-serif text-lg font-bold text-[#1F2937]">Doctor Leadership</h3>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                {clinicInfo?.doctor_name || 'Our dentist'} ({clinicInfo?.doctor_title || 'Owner & Head Dentist'}), providing direct clinical oversight for all dental treatments.
              </p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
