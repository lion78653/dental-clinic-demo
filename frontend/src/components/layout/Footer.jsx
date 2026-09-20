import React from 'react';
import { Link } from 'react-router-dom';
import { useClinic } from '../../context/ClinicContext';
import { Phone, MessageCircle, MapPin, Mail, Instagram, Linkedin, Facebook, Youtube, Clock, ShieldCheck, Heart } from 'lucide-react';

const SOCIAL_ICON_MAP = { Instagram, Facebook, LinkedIn: Linkedin, YouTube: Youtube };

export const Footer = () => {
  const { clinicInfo, schedule } = useClinic();

  return (
    <footer className="bg-[#24352D] text-[#E5ECE8] pt-16 pb-24 md:pb-16 border-t border-[#31463C]" data-testid="main-footer">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8 pb-12 border-b border-[#3B5448]">
          {/* Clinic Brand & Bio */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#4A6B5D] text-white flex items-center justify-center font-serif text-xl font-bold shadow-sm">
                {(clinicInfo?.name || 'YC').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || 'YC'}
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-white tracking-tight uppercase">{clinicInfo?.name || 'Your Dental Clinic'}</h3>
                <p className="text-xs text-[#A8BEB4] font-medium tracking-wide uppercase">{clinicInfo?.doctor_name || 'Dentist'}</p>
              </div>
            </div>
            <p className="text-sm text-[#B8CCC2] leading-relaxed">
              Gentle, modern, and high-standard dental care located in {clinicInfo?.area || 'your neighbourhood'}. Providing compassionate clinical treatments in a calm, welcoming environment.
            </p>
            {/* Google Verified Review Badge */}
            <a 
              href={clinicInfo?.google_maps_url || "https://www.google.com/maps/search/?api=1&query=Your+Dental+Clinic"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#2E4238] hover:bg-[#395246] border border-[#446153] px-3.5 py-2 rounded-xl text-xs font-medium text-white shadow-sm transition-colors group" 
              data-testid="footer-google-badge"
            >
              <span className="text-[#FBBF24] font-bold text-sm">★ {clinicInfo?.rating || 5.0}</span>
              <span className="text-[#D0DFD8] group-hover:text-white">from {clinicInfo?.review_count ?? 24} Google Reviews ↗</span>
            </a>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-base font-semibold text-white tracking-wide border-b border-[#3B5448] pb-2">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm text-[#B8CCC2]">
              <li>
                <Link to="/" data-testid="footer-link-home" className="hover:text-white transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/about" data-testid="footer-link-about" className="hover:text-white transition-colors">About The Clinic</Link>
              </li>
              <li>
                <Link to="/dentist-profile" data-testid="footer-link-doctor" className="hover:text-white transition-colors">{clinicInfo?.doctor_name || 'Our Dentist'}</Link>
              </li>
              <li>
                <Link to="/treatments" data-testid="footer-link-treatments" className="hover:text-white transition-colors">Dental Treatments</Link>
              </li>
              <li>
                <Link to="/gallery" data-testid="footer-link-gallery" className="hover:text-white transition-colors">Clinic Gallery</Link>
              </li>
              <li>
                <Link to="/testimonials" data-testid="footer-link-reviews" className="hover:text-white transition-colors">Patient Reviews</Link>
              </li>
              <li>
                <Link to="/book-appointment" data-testid="footer-link-book" className="hover:text-white font-medium text-[#7DE2B8] transition-colors">Book Appointment</Link>
              </li>
            </ul>
          </div>

          {/* Treatments Highlights */}
          <div className="space-y-4">
            <h4 className="font-serif text-base font-semibold text-white tracking-wide border-b border-[#3B5448] pb-2">
              Popular Treatments
            </h4>
            <ul className="space-y-2 text-sm text-[#B8CCC2]">
              <li>
                <Link to="/treatments/root-canals" className="hover:text-white transition-colors">Root Canal Treatment</Link>
              </li>
              <li>
                <Link to="/treatments/teeth-whitening" className="hover:text-white transition-colors">Teeth Whitening</Link>
              </li>
              <li>
                <Link to="/treatments/teeth-cleaning" className="hover:text-white transition-colors">Teeth Cleaning & Polishing</Link>
              </li>
              <li>
                <Link to="/treatments/aligners" className="hover:text-white transition-colors">Clear Aligners & Braces</Link>
              </li>
              <li>
                <Link to="/treatments/smile-designing" className="hover:text-white transition-colors">Smile Designing</Link>
              </li>
              <li>
                <Link to="/treatments/dental-implants" className="hover:text-white transition-colors">Dental Implants</Link>
              </li>
              <li>
                <Link to="/treatments/paediatric-dentistry" className="hover:text-white transition-colors">Kids & Paediatric Dentistry</Link>
              </li>
            </ul>
          </div>

          {/* Clinic Location & Contact */}
          <div className="space-y-4">
            <h4 className="font-serif text-base font-semibold text-white tracking-wide border-b border-[#3B5448] pb-2">
              Clinic & Location
            </h4>
            <div className="space-y-3 text-sm text-[#B8CCC2]">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#8CB4A2] flex-shrink-0 mt-1" />
                <p className="leading-snug">
                  {clinicInfo?.address || '[Clinic Address Line, Area, City, State PIN, Country]'}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#8CB4A2] flex-shrink-0" />
                <span>{schedule?.working_days?.length ? `${schedule.working_days[0]} - ${schedule.working_days[schedule.working_days.length - 1]}` : 'Mon - Sat'}: {schedule?.opening_time || '10:00 AM'} - {schedule?.closing_time || '08:00 PM'}</span>
              </div>
            </div>

            {/* Call & WhatsApp buttons */}
            <div className="flex flex-col gap-2">
              <a href={`tel:${clinicInfo?.phone?.replace(/\s+/g, '')}`}
                data-testid="footer-phone"
                className="w-fit h-8 px-3 rounded-lg bg-[#2E4238] border border-[#446153] flex items-center gap-1.5 text-[#B8CCC2] hover:text-white hover:bg-[#4A6B5D] transition-colors text-xs font-medium"
              >
                <Phone className="w-4 h-4" />
                <span>Call</span>
              </a>
              <a href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20book%20an%20appointment.`}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-whatsapp"
                className="w-fit h-8 px-3 rounded-lg bg-[#2E4238] border border-[#446153] flex items-center gap-1.5 text-[#B8CCC2] hover:text-white hover:bg-[#4A6B5D] transition-colors text-xs font-medium"
                title="WhatsApp Direct"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>

            {/* Social Links */}
            <div className="pt-2 flex items-center gap-3">
              {(clinicInfo?.social_links || [])
                .filter((link) => link.url && link.url.trim())
                .map((link) => {
                  const IconComponent = SOCIAL_ICON_MAP[link.platform];
                  if (!IconComponent) return null;
                  return (
                    <a key={link.platform}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`footer-${link.platform.toLowerCase()}`}
                      className="w-8 h-8 rounded-lg bg-[#2E4238] border border-[#446153] flex items-center justify-center text-[#B8CCC2] hover:text-white hover:bg-[#4A6B5D] transition-colors"
                      title={link.platform}
                    >
                      <IconComponent className="w-4 h-4" />
                    </a>
                  );
                })}
              <a
              
                href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20book%20an%20appointment.`}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-whatsapp"
                className="h-8 px-3 rounded-lg bg-[#2E4238] border border-[#446153] flex items-center gap-1.5 text-[#B8CCC2] hover:text-white hover:bg-[#4A6B5D] transition-colors text-xs font-medium"
                title="WhatsApp Direct"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8BA196]">
          <p>© {new Date().getFullYear()} {clinicInfo?.name || 'Your Dental Clinic'}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>{clinicInfo?.area || 'Your City'}</span>
            <Link to="/admin/login" data-testid="footer-admin-link" className="hover:text-white transition-colors opacity-70 hover:opacity-100">
              Clinic Staff Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
