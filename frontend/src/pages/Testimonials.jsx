import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Star, MessageSquareQuote, CheckCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClinic } from '../context/ClinicContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;

export const Testimonials = () => {
  const { clinicInfo } = useClinic();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`${API}/testimonials`);
        if (res.data) setReviews(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, []);

  return (
    <div className="space-y-16 pb-16" data-testid="testimonials-page">
      
      {/* Header Banner */}
      <section className="bg-white border-b border-[#E8E4DA] py-12 sm:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-3xl space-y-3">

            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
              Patient Experiences & Reviews
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Genuine feedback from patients visiting {clinicInfo?.doctor_name || 'our dentist'} at {clinicInfo?.name || 'the clinic'}{clinicInfo?.area ? ` in ${clinicInfo.area}` : ''}.
            </p>
          </div>

          {/* Rating Highlight Card */}
          <div className="bg-[#FAF8F4] rounded-2xl p-6 border border-[#E8E4DA] flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#4A6B5D] text-white flex items-center justify-center font-serif text-2xl font-bold">
                {clinicInfo?.rating || 5.0}
              </div>
              <div>
                <div className="flex items-center text-[#EAB308]">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="font-bold text-sm text-[#1F2937] mt-0.5">{clinicInfo?.rating || 5.0} Star Rating on Google</p>
                <p className="text-xs text-[#6B7280]" data-testid="reviews-page-count">Based on {clinicInfo?.review_count ?? reviews.length} google verified patient reviews</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={clinicInfo?.google_maps_url || "https://www.google.com/maps/search/?api=1&query=Your+Dental+Clinic"}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="view-google-reviews-external-btn"
                className="inline-flex items-center gap-2 bg-white border border-[#D5CFBF] hover:bg-[#EFECE4] text-[#1F2937] px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm"
              >
                <span>Open Google Maps Reviews ↗</span>
              </a>

              <Link
                to="/book-appointment"
                data-testid="reviews-page-book-btn"
                className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3B574B] text-white px-6 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm"
              >
                <span>Book Appointment</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Grid */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="verified-reviews-wall">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              data-testid={`review-item-${rev.id}`}
              className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E8E4DA] shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-[#EAB308]">
                    {[...Array(rev.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-[#4A6B5D] bg-[#E8EFEA] px-2.5 py-1 rounded-md">
                    {rev.treatment_tag}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-[#374151] italic leading-relaxed">
                  "{rev.review_text}"
                </p>
              </div>

              <div className="pt-4 border-t border-[#E8E4DA] flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[#1F2937] text-sm">{rev.author_name}</p>
                  <p className="text-[#6B7280]">{rev.date}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4A6B5D]">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Verified Patient
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};
