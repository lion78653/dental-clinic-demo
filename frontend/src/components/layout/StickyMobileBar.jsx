import React from 'react';
import { Link } from 'react-router-dom';
import { useClinic } from '../../context/ClinicContext';
import { Phone, MessageCircle, Calendar } from 'lucide-react';

export const StickyMobileBar = () => {
  const { clinicInfo } = useClinic();

  return (
    <div 
      data-testid="sticky-mobile-action-bar"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#FAF8F4]/98 backdrop-blur-lg border-t border-[#DDD8CB] p-2.5 px-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
    >
      <div className="grid grid-cols-3 gap-2">
        {/* Call Now */}
        <a
          href={`tel:${clinicInfo?.phone?.replace(/\s+/g, '') || "0000000000"}`}
          data-testid="sticky-mobile-call"
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-white border border-[#D5CFBF] text-[#1F2937] hover:bg-[#F3F0E6] transition-colors active:scale-95"
        >
          <Phone className="w-4 h-4 text-[#4A6B5D] mb-0.5" />
          <span className="text-[11px] font-semibold">Call Now</span>
        </a>

        {/* WhatsApp */}
        <a
          href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20would%20like%20to%20book%20an%20appointment.`}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="sticky-mobile-whatsapp"
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-[#25D366]/10 border border-[#25D366]/30 text-[#128C7E] hover:bg-[#25D366]/20 transition-colors active:scale-95"
        >
          <MessageCircle className="w-4 h-4 mb-0.5" />
          <span className="text-[11px] font-semibold">WhatsApp</span>
        </a>

        {/* Book Appointment */}
        <Link
          to="/book-appointment"
          data-testid="sticky-mobile-book"
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-[#4A6B5D] text-white shadow-sm hover:bg-[#3E5C4E] transition-colors active:scale-95"
        >
          <Calendar className="w-4 h-4 mb-0.5" />
          <span className="text-[11px] font-bold">Book Visit</span>
        </Link>
      </div>
    </div>
  );
};
