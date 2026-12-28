import React from 'react';
import { ArrowRight } from 'lucide-react';
import { COVER_LETTER_TEMPLATES, CV_TEMPLATES, RESUME_TEMPLATES } from '../data/templates';
import { useAppStore } from '../store/useAppStore';
import { BackButton } from '../components/BackButton';

const PHILOSOPHY_ITEMS = [
  {
    title: 'Practical by Design',
    body: 'The product focuses on real document-creation needs rather than unnecessary features.',
  },
  {
    title: 'Simple Workflows',
    body: 'Creating another resume version or a matching cover letter should not require starting from scratch.',
  },
  {
    title: 'Flexible Templates',
    body: 'Different roles, fields, and application formats call for different layouts—without locking you into a single structure.',
  },
  {
    title: 'Open Access',
    body: 'No subscriptions, paywalls, or export fees are required to create and download documents.',
  },
  {
    title: 'Built Around Everyday Needs',
    body: 'Students, job seekers, freelancers, professionals, and small teams can open the editor and finish a document quickly.',
  },
];

const AUDIENCE_ITEMS = [
  'Students and fresh graduates',
  'Job seekers applying to multiple roles',
  'Professionals maintaining different resume versions',
  'Freelancers and independent creators',
  'Small agencies and creative teams',
  'Individuals who need a quick, practical document editor',
];

export const AboutPage: React.FC = () => {
  const { navigate } = useAppStore();

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6 sm:space-y-10">
      <div>
        <BackButton fallback={{ page: 'home' }} />
      </div>
      {/* 1. About FOLIOVERSE */}
      <header className="space-y-3 sm:space-y-4 border-b border-zinc-200 pb-6 sm:pb-8">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF]">
          Background
        </div>
        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900">
          About FOLIOVERSE
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl">
          FOLIOVERSE is a document editor for creating, customizing, saving, and exporting resumes, CVs, and cover letters.
        </p>
      </header>

      {/* 2. Why It Was Created */}
      <section aria-labelledby="why-created" className="space-y-4">
        <h2 id="why-created" className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
          Why It Was Created
        </h2>
        <p className="text-sm sm:text-[15px] text-zinc-700 leading-relaxed">
          FOLIOVERSE started from a practical everyday situation. People around me regularly needed clear, well-structured documents for different goals, often on short notice:
        </p>
        <ul className="space-y-2 text-sm text-zinc-700 pl-5 list-disc leading-relaxed">
          <li>Friends applying to different jobs who needed multiple tailored versions of the same resume.</li>
          <li>Students preparing resumes for internships, campus placements, and their first full-time roles.</li>
          <li>Cousins and family members putting together resumes, CVs, and other professional documents.</li>
          <li>Younger students who occasionally needed clean academic or application-related documents.</li>
          <li>Clients and team members connected with a small creative and development agency who needed straightforward documents without interrupting bigger projects.</li>
        </ul>
      </section>

      {/* 3. The Everyday Problem */}
      <section aria-labelledby="everyday-problem" className="space-y-4">
        <h2 id="everyday-problem" className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
          The Everyday Problem
        </h2>
        <p className="text-sm sm:text-[15px] text-zinc-700 leading-relaxed">
          Updating a resume, preparing another version for a different opportunity, or writing a matching cover letter should be straightforward. In practice, it often takes far longer than it should.
        </p>
        <p className="text-sm sm:text-[15px] text-zinc-700 leading-relaxed">
          People end up switching between multiple tools, nudging margins and spacing by hand, duplicating messy files, or navigating complex design software built for posters and presentations rather than structured career documents. Even capable design tools are rarely the quickest or most convenient way to get an everyday document done cleanly.
        </p>
      </section>

      {/* 4. The Idea Behind the Product */}
      <section aria-labelledby="idea-behind" className="space-y-4">
        <h2 id="idea-behind" className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
          The Idea Behind the Product
        </h2>
        <p className="text-sm sm:text-[15px] text-zinc-700 leading-relaxed">
          FOLIOVERSE was shaped around that gap: a lightweight, focused, and accessible tool dedicated specifically to resumes, CVs, and cover letters. Instead of burying basic editing behind complicated menus or rigid document layouts, it separates your written content from the visual template so you can revise text, switch layouts, adjust typography, and export when you are ready.
        </p>
      </section>

      {/* 5. What FOLIOVERSE Helps You Do */}
      <section aria-labelledby="helps-you-do" className="space-y-5">
        <h2 id="helps-you-do" className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
          What FOLIOVERSE Helps You Do
        </h2>
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="bg-white border border-zinc-200 rounded-lg p-3 sm:p-5 space-y-0.5 sm:space-y-1">
            <div className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums">
              {RESUME_TEMPLATES.length}
            </div>
            <div className="text-[11px] sm:text-sm font-medium text-zinc-900 leading-snug">Resume templates</div>
            <p className="hidden sm:block text-xs text-zinc-500 leading-relaxed">
              Single- and two-column layouts, including ATS-friendly structures.
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-lg p-3 sm:p-5 space-y-0.5 sm:space-y-1">
            <div className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums">
              {CV_TEMPLATES.length}
            </div>
            <div className="text-[11px] sm:text-sm font-medium text-zinc-900 leading-snug">CV templates</div>
            <p className="hidden sm:block text-xs text-zinc-500 leading-relaxed">
              Multi-page layouts with page numbers and manual page breaks.
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-lg p-3 sm:p-5 space-y-0.5 sm:space-y-1">
            <div className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums">
              {COVER_LETTER_TEMPLATES.length}
            </div>
            <div className="text-[11px] sm:text-sm font-medium text-zinc-900 leading-snug">Cover letter templates</div>
            <p className="hidden sm:block text-xs text-zinc-500 leading-relaxed">
              Structured letters with optional resume style matching and sender copying.
            </p>
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-6">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-zinc-700 leading-relaxed list-disc pl-5">
            <li>Create and maintain separate document versions in My Documents.</li>
            <li>Add, rename, hide, duplicate, and reorder sections.</li>
            <li>Switch templates without deleting your written information.</li>
            <li>Customize fonts, colors, spacing, borders, headers, footers, and page sizes.</li>
            <li>Crop profile photos, draw or upload signatures, and place optional logos.</li>
            <li>Export selectable-text PDFs, print to PDF, and keep JSON backups.</li>
          </ul>
        </div>
      </section>

      {/* 6. Our Philosophy */}
      <section aria-labelledby="philosophy" className="space-y-5">
        <h2 id="philosophy" className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
          Our Philosophy
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {PHILOSOPHY_ITEMS.map((item, idx) => (
            <div
              key={item.title}
              className={`bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 space-y-1.5 ${
                idx === PHILOSOPHY_ITEMS.length - 1 ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="font-mono text-[11px] text-[#1E40AF] tabular-nums">
                0{idx + 1}
              </div>
              <h3 className="font-display text-[15px] sm:text-base font-semibold text-zinc-900">{item.title}</h3>
              <p className="text-[13px] sm:text-sm text-zinc-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Access & Data */}
      <section
        aria-labelledby="open-access"
        className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-8 space-y-2.5 sm:space-y-3"
      >
        <h2 id="open-access" className="font-display text-lg sm:text-xl font-bold text-zinc-900">
          Access &amp; Privacy
        </h2>
        <p className="text-[13px] sm:text-[15px] text-zinc-700 leading-relaxed">
          All editing, design, and export features are available without subscriptions, feature locks, or export fees.
        </p>
        <p className="text-[13px] sm:text-sm text-zinc-600 leading-relaxed">
          Saved documents remain in your browser and can be exported as PDF files or JSON backups at any time.
        </p>
      </section>

      {/* 8. Who It Is For */}
      <section aria-labelledby="who-it-is-for" className="space-y-4">
        <div className="space-y-1">
          <h2 id="who-it-is-for" className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
            Who It Is For
          </h2>
          <p className="text-sm text-zinc-600">
            FOLIOVERSE is designed for anyone who needs straightforward, editable professional documents:
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {AUDIENCE_ITEMS.map((label) => (
            <div
              key={label}
              className="bg-white border border-zinc-200 rounded-md px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-sm text-zinc-800"
            >
              {label}
            </div>
          ))}
        </div>
      </section>

      {/* 9. Creator & Ownership */}
      <section aria-labelledby="creator-ownership" className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-8 space-y-2">
        <h2 id="creator-ownership" className="font-display text-base sm:text-lg font-bold text-zinc-900">
          Creator &amp; Ownership
        </h2>
        <p className="text-[13px] sm:text-sm text-zinc-700 leading-relaxed">
          FOLIOVERSE is created and maintained by <span className="font-semibold text-zinc-900">Anurag Chaudhary</span>.
        </p>
        <p className="text-xs text-zinc-500">
          © 2026 Anurag Chaudhary. All rights reserved.
        </p>
      </section>

      {/* Actions */}
      <div className="pt-6 border-t border-zinc-200 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => navigate({ page: 'templates' })}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer"
        >
          Browse Templates
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'help' })}
          className="px-4 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
        >
          Read Help &amp; Guide
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'documents' })}
          className="px-3 py-2 text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
        >
          Go to My Documents
        </button>
      </div>
    </div>
  );
};
