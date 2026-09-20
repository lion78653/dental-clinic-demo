import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useClinic } from '../context/ClinicContext';
import { Search, ArrowRight, Sparkles, Clock, Check } from 'lucide-react';

export const Treatments = () => {
  const { treatments, clinicInfo } = useClinic();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = [
    'All',
    'Preventive & Diagnostic',
    'Restorative & General Dentistry',
    'Cosmetic & Smile Enhancement',
    'Orthodontics & Aligners',
    'Paediatric (Kids) Dentistry',
    'Advanced & Surgical Care'
  ];

  const filtered = treatments.filter((t) => {
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.short_description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-12 pb-16" data-testid="treatments-directory-page">
      
      {/* Header Banner */}
      <section className="bg-white border-b border-[#E8E4DA] py-12">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs uppercase font-bold tracking-widest text-[#4A6B5D]">Dental Services</span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1F2937]">
              Verified Treatments & Services
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563]">
              Explore our full range of {treatments.length || '20+'} dental treatments available at {clinicInfo?.name || 'our clinic'}{clinicInfo?.area ? ` in ${clinicInfo.area}` : ''}.
            </p>
          </div>

          {/* Search bar & category buttons */}
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between pt-2">
            
            {/* Search Input */}
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="treatment-search-input"
                placeholder="Search treatments (e.g. root canal, aligners, whitening)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#FAF8F4] border border-[#D5CFBF] pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#4A6B5D] transition-all"
              />
            </div>

            {/* Results count */}
            <div className="text-xs font-semibold text-[#6B7280]">
              Showing {filtered.length} of {treatments.length} treatments
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none" data-testid="treatments-page-category-filters">
            {categories.map((cat) => (
              <button
                key={cat}
                data-testid={`category-filter-${cat.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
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

      {/* Treatments Grid */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-[#E8E4DA] p-8 space-y-3" data-testid="no-treatments-found">
            <p className="font-serif text-xl font-bold text-[#1F2937]">No treatments found matching "{searchQuery}"</p>
            <p className="text-sm text-[#6B7280]">Try searching for different keywords or clear the category filter.</p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
              className="text-xs font-bold text-[#4A6B5D] bg-[#E8EFEA] px-4 py-2 rounded-lg hover:bg-[#D7E6DD]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="all-treatments-grid">
            {filtered.map((t) => (
              <div
                key={t.id}
                data-testid={`treatment-item-${t.slug}`}
                className="bg-white rounded-2xl overflow-hidden border border-[#E8E4DA] hover:border-[#4A6B5D]/50 hover:shadow-lg transition-all duration-300 flex flex-col group"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#EFECE4]">
                  <img
                    src={t.image_url}
                    alt={t.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-[#4A6B5D] text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                    {t.category}
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <h2 className="font-serif text-xl font-bold text-[#1F2937] group-hover:text-[#4A6B5D] transition-colors">
                      {t.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5563] line-clamp-3 leading-relaxed">
                      {t.short_description}
                    </p>

                    {/* Highlights bullets if available */}
                    {t.highlights && t.highlights.length > 0 && (
                      <div className="pt-2 space-y-1 text-xs text-[#374151]">
                        {t.highlights.slice(0, 2).map((h, i) => (
                          <div key={i} className="flex items-center gap-1.5 text-[#4A6B5D]">
                            <Check className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="text-[#4B5563]">{h}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#F0ECE1] flex items-center justify-between gap-3">
                    <Link
                      to={`/treatments/${t.slug}`}
                      data-testid={`treatment-details-link-${t.slug}`}
                      className="text-xs font-semibold text-[#4B5563] hover:text-[#1F2937] transition-colors"
                    >
                      Read More →
                    </Link>

                    <Link
                      to={`/book-appointment?treatment=${encodeURIComponent(t.name)}`}
                      data-testid={`treatment-book-btn-${t.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#4A6B5D] hover:bg-[#3B574B] px-3.5 py-2 rounded-xl transition-all shadow-sm"
                    >
                      <span>Book Slot</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
