import React from 'react';
import { ChevronDown } from 'lucide-react';

// A collapsible bar. Reusable for any long admin form.
// status: 'open' | 'closed' (optional) gives the bar an Open/Closed look and pill.
export const AccordionItem = ({ id, title, summary, open, onToggle, hasError = false, status, children }) => {
  const isClosed = status === 'closed';

  const frame = isClosed
    ? 'border border-dashed border-[#D5CFBF]'
    : 'border border-[#E8E4DA] border-l-4 border-l-[#4A6B5D]';

  const header = open
    ? isClosed
      ? 'bg-[#6B7280] text-white'
      : 'bg-[#4A6B5D] text-white'
    : isClosed
      ? 'bg-[#EFECE4] text-[#4B5563] hover:bg-[#E8E4DA]'
      : 'bg-[#E8EFEA] text-[#2F4A3F] hover:bg-[#DCE8E0]';

  const summaryColor = open ? 'text-white/90' : isClosed ? 'text-[#5F6673]' : 'text-[#4A6B5D]';

  const pill = open
    ? 'bg-white/20 text-white'
    : isClosed
      ? 'bg-white text-[#6B7280] border border-[#D5CFBF]'
      : 'bg-[#4A6B5D] text-white';

  return (
    <div className={`rounded-xl overflow-hidden ${frame}`} data-testid={`accordion-${id}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 sm:py-3.5 text-left transition-colors ${header}`}
      >
        <span className="min-w-0">
          <span className="block text-sm sm:text-base font-bold">{title}</span>
          {summary && <span className={`block text-xs sm:text-sm truncate ${summaryColor}`}>{summary}</span>}
        </span>
        <span className="flex items-center gap-2 flex-shrink-0">
          {hasError && (
            <span className="text-[11px] sm:text-xs font-bold bg-white text-red-600 px-2 py-0.5 rounded-full">
              Needs attention
            </span>
          )}
          {status && (
            <span className={`text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full ${pill}`}>
              {isClosed ? 'Closed' : 'Open'}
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
};