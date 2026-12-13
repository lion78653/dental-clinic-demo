import React from 'react';
import { ChevronDown } from 'lucide-react';

// A collapsible bar. Reusable for any long admin form.
export const AccordionItem = ({ id, title, summary, open, onToggle, hasError = false, children }) => (
  <div className="rounded-xl overflow-hidden border border-[#E8E4DA]" data-testid={`accordion-${id}`}>
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={`${id}-panel`}
      className="w-full flex items-center justify-between gap-3 px-4 py-3 sm:py-4 bg-[#4A6B5D] hover:bg-[#3F5C4F] text-white text-left transition-colors"
    >
      <span className="min-w-0">
        <span className="block text-sm sm:text-base font-bold">{title}</span>
        {summary && <span className="block text-xs sm:text-sm text-white/80 truncate">{summary}</span>}
      </span>
      <span className="flex items-center gap-2 flex-shrink-0">
        {hasError && (
          <span className="text-[11px] sm:text-xs font-bold bg-white text-red-600 px-2 py-0.5 rounded-full">
            Needs attention
          </span>
        )}
        <ChevronDown className={`w-5 h-5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </span>
    </button>
    {open && (
      <div id={`${id}-panel`} className="p-4 bg-[#FAF8F4] space-y-3">
        {children}
      </div>
    )}
  </div>
);