import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { useClinic } from '../../context/ClinicContext';
import { Phone, MessageCircle, Calendar, Menu, X, Sparkles, MapPin } from 'lucide-react';

export const Navbar = () => {
  const { clinicInfo } = useClinic();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Treatments', path: '/treatments' },
    { name: 'Dentist', path: '/dentist-profile' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'Reviews', path: '/testimonials' },
    { name: 'Contact', path: '/contact' },
  ];

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#E8E4DA] transition-all">
      {/* Top micro bar for clinic info */}
      <div className="bg-[#4A6B5D] text-[#FBF9F5] py-1.5 px-4 sm:px-6 text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#E3EDE8]" />
              {clinicInfo?.area || 'Your Area, City'}
            </span>
            <a 
              href={clinicInfo?.google_maps_url || "https://www.google.com/maps/search/?api=1&query=Your+Dental+Clinic"}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="nav-google-reviews-pill"
              className="hidden md:inline-flex items-center gap-1 bg-[#3B574B] hover:bg-[#2F473D] px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-[#F7FBF9] transition-colors"
              title="View verified 5.0 rating on Google Maps"
            >
              ★ {clinicInfo?.rating || 5.0} Google Rating ({clinicInfo?.review_count ?? 24} Reviews) ↗
            </a>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <a 
              href={`tel:${clinicInfo?.phone?.replace(/\s+/g, '')}`} 
              data-testid="nav-top-phone"
              className="flex items-center gap-1.5 hover:text-white transition-colors"
              title={clinicInfo?.phone || "+00 00000 00000"}
            >
              <Phone className="w-4 h-4" />
              <span className="hidden lg:inline">Call</span>
            </a>
            <a 
              href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20book%20an%20appointment.`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="nav-top-whatsapp"
              className="flex items-center gap-1.5 hover:text-white transition-colors"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden lg:inline">WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link to="/" data-testid="nav-logo" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-[#4A6B5D] text-white flex items-center justify-center font-serif text-xl font-bold shadow-sm group-hover:bg-[#3E5C4E] transition-colors">
              {(clinicInfo?.name || 'YC').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || 'YC'}
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#1F2937] group-hover:text-[#4A6B5D] transition-colors uppercase">
                {clinicInfo?.name || 'Your Dental Clinic'}
              </span>
              <span className="text-[11px] sm:text-xs tracking-wider uppercase font-medium text-[#6B7280]">
                {clinicInfo?.doctor_name || 'Dentist'} • {clinicInfo?.category || 'Dental Clinic'}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2" data-testid="desktop-nav">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                data-testid={`nav-link-${link.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive(link.path)
                    ? 'text-[#4A6B5D] bg-[#4A6B5D]/10 font-semibold'
                    : 'text-[#4B5563] hover:text-[#1F2937] hover:bg-[#EFECE4]'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          {/* Primary CTA & Phone Action */}
          <div className="hidden sm:flex items-center gap-3">
            <a
              href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20book%20an%20appointment.`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="nav-whatsapp-cta"
              className="p-2.5 rounded-full border border-[#D5CFBF] text-[#4A6B5D] hover:bg-[#4A6B5D] hover:text-white transition-all shadow-sm"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
            <Link
              to="/book-appointment"
              data-testid="nav-book-appointment-btn"
              className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3E5C4E] text-white px-5 py-2.5 rounded-xl font-medium text-sm shadow-sm hover:shadow transition-all duration-200"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Appointment</span>
            </Link>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              to="/book-appointment"
              data-testid="nav-mobile-book-btn"
              className="sm:hidden inline-flex items-center gap-1.5 bg-[#4A6B5D] text-white px-3 py-1.5 rounded-lg text-xs font-semibold"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book</span>
            </Link>
            <button
              type="button"
              data-testid="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-[#374151] hover:bg-[#EFECE4] transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu — rendered via Portal to escape the header's backdrop-blur boundary */}
      {mobileMenuOpen && createPortal(
        <>
          {/* Dark backdrop overlay */}
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Slide-in panel from the right */}
          <div
            data-testid="mobile-menu-drawer"
            className="fixed top-0 right-0 z-50 h-screen w-[82%] max-w-xs bg-[#FAF8F4] px-4 pt-4 pb-6 space-y-2 shadow-2xl overflow-y-auto lg:hidden animate-in slide-in-from-right duration-200"
          >
            <div className="flex items-center justify-end pb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-[#374151] hover:bg-[#EFECE4] transition-colors"
                aria-label="Close menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex flex-col space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  data-testid={`mobile-nav-link-${link.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                    isActive(link.path)
                      ? 'text-[#4A6B5D] bg-[#4A6B5D]/10 font-semibold'
                      : 'text-[#374151] hover:bg-[#EFECE4]'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="pt-4 border-t border-[#E8E4DA] flex flex-col gap-2.5">
              <Link
                to="/book-appointment"
                data-testid="mobile-menu-book-btn"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 bg-[#4A6B5D] text-white py-3 rounded-xl font-medium text-sm shadow-sm"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Appointment</span>
              </Link>
              <div className="grid grid-cols-2 gap-2">
                <a href={`tel:${clinicInfo?.phone?.replace(/\s+/g, '')}`}
                  data-testid="mobile-menu-call-btn"
                  className="flex items-center justify-center gap-2 border border-[#D5CFBF] bg-white py-2.5 rounded-xl text-xs font-semibold text-[#1F2937]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#4A6B5D]" />
                  <span>Call Clinic</span>
                </a>
                <a href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20book%20an%20appointment.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="mobile-menu-wa-btn"
                  className="flex items-center justify-center gap-2 border border-[#D5CFBF] bg-white py-2.5 rounded-xl text-xs font-semibold text-[#4A6B5D]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </>,
        document.body
      )}
    </header>
  );
};
