import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useClinic } from '../context/ClinicContext';
import { X, ZoomIn, Image as ImageIcon } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;

export const Gallery = () => {
  const { clinicInfo } = useClinic();
  const [gallery, setGallery] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeImage, setActiveImage] = useState(null);
  const [loading, setLoading] = useState(true);

  const categories = ['All', 'Clinic Interior', 'Treatment Suites', 'Consultation', 'Technology'];

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const res = await axios.get(`${API}/gallery`);
        if (res.data) setGallery(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchGallery();
  }, []);

  const filtered = selectedCategory === 'All'
    ? gallery
    : gallery.filter((item) => item.category === selectedCategory);

  return (
    <div className="space-y-12 pb-16" data-testid="gallery-page">
      
      {/* Header Banner */}
      <section className="bg-white border-b border-[#E8E4DA] py-12">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">Clinic Photos</span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
            {clinicInfo?.name || 'Our Clinic'} Gallery
          </h1>
          <p className="text-sm sm:text-base text-[#4B5563] max-w-2xl">
            A glimpse into our serene lounge, ergonomic treatment rooms, and advanced diagnostic setup{clinicInfo?.area ? ` in ${clinicInfo.area}` : ''}.
          </p>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 pt-4 overflow-x-auto scrollbar-none" data-testid="gallery-category-filters">
            {categories.map((cat) => (
              <button
                key={cat}
                data-testid={`gallery-filter-${cat.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-[#4A6B5D] text-white shadow-sm'
                    : 'bg-[#FAF8F4] border border-[#E8E4DA] text-[#4B5563] hover:bg-[#EFECE4]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-4 border-[#4A6B5D] border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="gallery-items-grid">
            {filtered.map((item) => (
              <div
                key={item.id}
                data-testid={`gallery-card-${item.id}`}
                onClick={() => setActiveImage(item)}
                className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-[#EAE7DF] border border-[#E8E4DA] shadow-sm cursor-pointer hover:shadow-lg transition-all"
              >
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-5 flex flex-col justify-end text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#A8BEB4] bg-[#2E4238]/80 px-2 py-0.5 rounded-md">
                        {item.category}
                      </span>
                      <p className="font-serif font-bold text-base text-white mt-1">{item.title}</p>
                      {item.description && (
                        <p className="text-xs text-[#E5ECE8] line-clamp-1 mt-0.5">{item.description}</p>
                      )}
                    </div>
                    <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <ZoomIn className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      {activeImage && (
        <div
          data-testid="gallery-lightbox-modal"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in"
          onClick={() => setActiveImage(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#1F2937] rounded-2xl overflow-hidden shadow-2xl border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveImage(null)}
              data-testid="close-lightbox-btn"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="aspect-[16/10] sm:aspect-[16/9] bg-black">
              <img
                src={activeImage.image_url}
                alt={activeImage.title}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="p-4 sm:p-6 bg-[#18221D] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs text-[#8CB4A2] font-semibold">{activeImage.category}</span>
                <h3 className="font-serif text-lg sm:text-xl font-bold">{activeImage.title}</h3>
                {activeImage.description && (
                  <p className="text-xs sm:text-sm text-[#B8CCC2] mt-1">{activeImage.description}</p>
                )}
              </div>
              <p className="text-xs text-[#8CB4A2] flex-shrink-0">{clinicInfo?.name || 'Your Clinic'} • {clinicInfo?.doctor_name || 'Our Dentist'}</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
