import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useClinic } from '../context/ClinicContext';
import { CheckCircle2, Calendar, HelpCircle, ArrowRight, ArrowLeft, Phone, MessageCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;

export const TreatmentDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { treatments, clinicInfo } = useClinic();
  const [treatment, setTreatment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    const fetchTreatment = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`${API}/treatments/${slug}`);
        setTreatment(response.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTreatment();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 py-20 text-center space-y-4" data-testid="treatment-loading">
        <div className="w-10 h-10 border-4 border-[#4A6B5D] border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-sm text-[#6B7280]">Loading treatment details...</p>
      </div>
    );
  }

  if (!treatment) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 py-20 text-center space-y-4" data-testid="treatment-not-found">
        <h1 className="font-serif text-2xl font-bold text-[#1F2937]">Treatment Not Found</h1>
        <p className="text-sm text-[#6B7280]">The requested treatment page does not exist or has been modified.</p>
        <Link to="/treatments" className="inline-block bg-[#4A6B5D] text-white px-6 py-2.5 rounded-xl text-sm font-semibold">
          Back to All Treatments
        </Link>
      </div>
    );
  }

  // Related treatments
  const related = treatments
    .filter((t) => t.slug !== slug && (t.category === treatment.category || t.is_featured))
    .slice(0, 3);

  return (
    <div className="space-y-16 pb-20" data-testid="treatment-detail-page">
      
      {/* Top Breadcrumb & Hero */}
      <section className="bg-white border-b border-[#E8E4DA] py-10 sm:py-14">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <Link
            to="/treatments"
            data-testid="back-to-treatments-link"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A6B5D] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Treatments</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block bg-[#E8EFEA] text-[#2F5243] text-xs font-bold px-3 py-1 rounded-full">
                {treatment.category}
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
                {treatment.name}
              </h1>
              <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
                {treatment.short_description}
              </p>

              <div className="pt-4 flex flex-wrap gap-4">
                <Link
                  to={`/book-appointment?treatment=${encodeURIComponent(treatment.name)}`}
                  data-testid="detail-book-now-btn"
                  className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-7 py-3.5 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Book Appointment for {treatment.name}</span>
                </Link>

                <a
                  href={`tel:${clinicInfo?.phone?.replace(/\s+/g, '') || "0000000000"}`}
                  data-testid="detail-call-btn"
                  className="inline-flex items-center gap-2 border border-[#D5CFBF] bg-[#FAF8F4] hover:bg-[#EFECE4] text-[#1F2937] px-5 py-3.5 rounded-xl font-semibold text-sm transition-all"
                >
                  <Phone className="w-4 h-4 text-[#4A6B5D]" />
                  <span>Call: {clinicInfo?.phone || "+00 00000 00000"}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden shadow-xl aspect-[4/3] bg-[#EAE7DF] border-4 border-white">
                <img
                  src={treatment.image_url}
                  alt={treatment.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Main Content Details */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          <div className="lg:col-span-8 space-y-10">
            
            {/* Overview */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E8E4DA] space-y-4 shadow-sm">
              <h2 className="font-serif text-2xl font-bold text-[#1F2937]">Procedure Overview</h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                {treatment.full_description}
              </p>
              <p className="text-xs text-[#6B7280] italic">
                All procedures at {clinicInfo?.name || 'the clinic'} are carried out under the careful clinical guidance of {clinicInfo?.doctor_name || 'our dentist'}{clinicInfo?.area ? ` in ${clinicInfo.area}` : ''}.
              </p>
            </div>

            {/* Clinical Highlights */}
            {treatment.highlights && treatment.highlights.length > 0 && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E8E4DA] space-y-4 shadow-sm">
                <h2 className="font-serif text-2xl font-bold text-[#1F2937]">Key Benefits & Features</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {treatment.highlights.map((h, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FAF8F4] border border-[#E8E4DA]">
                      <CheckCircle2 className="w-4 h-4 text-[#4A6B5D] flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-semibold text-[#1F2937]">{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FAQs */}
            {treatment.faqs && treatment.faqs.length > 0 && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E8E4DA] space-y-4 shadow-sm" data-testid="treatment-faqs">
                <h2 className="font-serif text-2xl font-bold text-[#1F2937]">Frequently Asked Questions</h2>
                <div className="space-y-3">
                  {treatment.faqs.map((faq, i) => (
                    <div key={i} className="border border-[#E8E4DA] rounded-xl overflow-hidden bg-[#FAF8F4]">
                      <button
                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                        className="w-full text-left p-4 flex items-center justify-between gap-4 font-semibold text-sm text-[#1F2937] hover:bg-[#EFECE4] transition-colors"
                      >
                        <span>{faq.q}</span>
                        <span className="text-[#4A6B5D] font-bold text-lg">{openFaq === i ? '−' : '+'}</span>
                      </button>
                      {openFaq === i && (
                        <div className="p-4 pt-0 text-xs sm:text-sm text-[#4B5563] leading-relaxed border-t border-[#E8E4DA] bg-white">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Right Sidebar Booking Card */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-[#FAF8F4] rounded-2xl p-6 border border-[#E8E4DA] shadow-sm space-y-6 sticky top-28">
              <div className="space-y-2">
                <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">Quick Reservation</span>
                <h3 className="font-serif text-xl font-bold text-[#1F2937]">Book This Treatment</h3>
                <p className="text-xs text-[#6B7280]">
                  Reserve your appointment slot online with {clinicInfo?.doctor_name || 'our dentist'}. Requests are confirmed promptly by the clinic.
                </p>
              </div>

              <Link
                to={`/book-appointment?treatment=${encodeURIComponent(treatment.name)}`}
                data-testid="sidebar-book-btn"
                className="w-full flex items-center justify-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white py-3.5 rounded-xl font-bold text-sm shadow transition-all active:scale-95"
              >
                <Calendar className="w-4 h-4" />
                <span>Select Date & Slot</span>
              </Link>

              <div className="pt-4 border-t border-[#E8E4DA] space-y-3 text-xs text-[#4B5563]">
                <p className="font-semibold text-[#1F2937]">Prefer to speak with us first?</p>
                <a
                  href={`tel:${clinicInfo?.phone?.replace(/\s+/g, '') || "0000000000"}`}
                  className="flex items-center gap-2 text-[#4A6B5D] font-bold"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call {clinicInfo?.phone || '+00 00000 00000'}</span>
                </a>
                <a
                  href={`https://wa.me/${clinicInfo?.whatsapp || "910000000000"}?text=Hello,%20I%20have%20a%20question%20about%20${encodeURIComponent(treatment.name)}.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[#128C7E] font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Ask on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Related Treatments */}
      {related.length > 0 && (
        <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="font-serif text-2xl font-bold text-[#1F2937]">Related Dental Treatments</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((rel) => (
              <div key={rel.id} className="bg-white rounded-2xl p-5 border border-[#E8E4DA] flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#4A6B5D] bg-[#E8EFEA] px-2 py-0.5 rounded-md">
                    {rel.category}
                  </span>
                  <h3 className="font-serif text-lg font-bold text-[#1F2937]">{rel.name}</h3>
                  <p className="text-xs text-[#6B7280] line-clamp-2">{rel.short_description}</p>
                </div>
                <Link
                  to={`/treatments/${rel.slug}`}
                  className="text-xs font-bold text-[#4A6B5D] inline-flex items-center gap-1 hover:underline"
                >
                  <span>Explore</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
};
