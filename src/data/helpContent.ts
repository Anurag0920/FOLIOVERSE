import { AppRoute } from '../types/document';

export type HelpCategory =
  | 'Getting Started'
  | 'Resume Builder'
  | 'CV Builder'
  | 'Cover Letter Studio'
  | 'Templates'
  | 'Editing & Customization'
  | 'Design Studio'
  | 'Saving & Draft Recovery'
  | 'PDF Export & Printing'
  | 'Documents & Backups'
  | 'Privacy & Troubleshooting';

export const HELP_CATEGORIES: HelpCategory[] = [
  'Getting Started',
  'Resume Builder',
  'CV Builder',
  'Cover Letter Studio',
  'Templates',
  'Editing & Customization',
  'Design Studio',
  'Saving & Draft Recovery',
  'PDF Export & Printing',
  'Documents & Backups',
  'Privacy & Troubleshooting',
];

export interface HelpActionLink {
  label: string;
  route: AppRoute;
}

export interface FaqItem {
  id: string;
  number: string;
  category: HelpCategory;
  question: string;
  answers: string[];
  link?: HelpActionLink;
}

export interface StepGuide {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  link?: HelpActionLink;
}

export const FAQ_ITEMS: FaqItem[] = [
  // Getting Started (Q1–Q4)
  {
    id: 'faq-1',
    number: 'Q1',
    category: 'Getting Started',
    question: 'What is FOLIOVERSE?',
    answers: [
      'FOLIOVERSE is a document workspace for creating resumes, curriculum vitae (CVs), and cover letters.',
      'It includes a live page preview, structured section and block editors, customizable typography and page layouts, automatic draft saving, JSON backups, PDF export, and printing.',
    ],
    link: { label: 'Open Template Gallery', route: { page: 'templates' } },
  },
  {
    id: 'faq-2',
    number: 'Q2',
    category: 'Getting Started',
    question: 'Do I need to create an account?',
    answers: [
      'No. You can open the app and start creating documents immediately without signing up.',
      'Saved documents stay in this browser on your current device unless you export a JSON backup to move them elsewhere.',
    ],
  },
  {
    id: 'faq-3',
    number: 'Q3',
    category: 'Getting Started',
    question: 'How do I create my first resume?',
    answers: [
      'Open the Resume Builder from the navigation bar and choose either Start New Resume (Sample Data) or Start Blank. You can also browse the Template Gallery, filter by Resume, preview any layout, and start directly from it.',
      'Inside the editor, fill in your personal details and resume sections in the Content tab, adjust fonts, colors, spacing, and page settings in the Design, Page, and Media tabs, and click Export PDF or Print when you are finished.',
    ],
    link: { label: 'Go to Resume Builder', route: { page: 'resume-builder' } },
  },
  {
    id: 'faq-4',
    number: 'Q4',
    category: 'Getting Started',
    question: 'Can I create multiple resumes for different job applications?',
    answers: [
      'Yes. You can keep as many separate resumes as your browser storage allows. Open My Documents to duplicate an existing resume, rename each copy for a specific role or company, and tailor its summary, experience, skills, or template without modifying your original version.',
    ],
    link: { label: 'Open My Documents', route: { page: 'documents' } },
  },

  // Resume Builder & CV Builder (Q5–Q9)
  {
    id: 'faq-5',
    number: 'Q5',
    category: 'Resume Builder',
    question: 'What is the difference between a Resume and a CV?',
    answers: [
      'A resume is usually concise (one to two pages) and tailored to a specific job application, highlighting relevant roles, measurable results, projects, and skills.',
      'A CV (curriculum vitae) is typically longer and more comprehensive, often used for academic, research, clinical, legal, or grant applications. It includes detailed entries such as publications, teaching appointments, courses, awards, and references across multiple pages.',
    ],
    link: { label: 'Compare Resume & CV Builders', route: { page: 'cv-builder' } },
  },
  {
    id: 'faq-6',
    number: 'Q6',
    category: 'Resume Builder',
    question: 'Can I create a resume for a fresher or student?',
    answers: [
      'Yes. You can build a student or fresher resume by focusing on Education, Projects, Internships, Courses, Certifications, Skills, Volunteer work, and Awards.',
      'If you do not have full-time work experience yet, hide or remove the Work Experience section in the Content panel and move Education, Projects, or Internships to the top.',
    ],
    link: { label: 'Start a Resume', route: { page: 'resume-builder' } },
  },
  {
    id: 'faq-7',
    number: 'Q7',
    category: 'Editing & Customization',
    question: 'Can I add custom sections to my resume?',
    answers: [
      'Yes. At the bottom of the Content panel in the editor, you can add any of the built-in section types—including Summary, Work Experience, Education, Skills, Projects, Internships, Courses, Certifications, Awards, Languages, Publications, Volunteer, and References—as well as a Custom Section.',
      'Every section heading can be renamed, duplicated, toggled visible or hidden, moved between columns in two-column layouts, given a manual page break before it, or deleted.',
    ],
  },
  {
    id: 'faq-8',
    number: 'Q8',
    category: 'Editing & Customization',
    question: 'Can I reorder resume sections?',
    answers: [
      'Yes. In the Content panel, drag any section card using its drag handle on the left to move it into a new position. You can also use the up and down arrow controls on each section card as an alternative to dragging—which is especially helpful on touchscreens or keyboards.',
      'Entries inside sections can also be reordered using their drag handles or up/down controls.',
    ],
  },
  {
    id: 'faq-9',
    number: 'Q9',
    category: 'CV Builder',
    question: 'Can I switch templates after creating my resume?',
    answers: [
      'Yes. Open the Templates tab inside the left editor sidebar and select a different layout for your document. Switching templates updates typography, colors, header style, column setup, and spacing while keeping your personal details, sections, entries, custom headings, photos, and signatures.',
      'One caveat: layouts with different column counts may shift where sections appear on the page, and single-column layouts place all visible sections in one flow. Always review the live preview after switching.',
    ],
  },

  // Cover Letter Studio (Q10–Q12)
  {
    id: 'faq-10',
    number: 'Q10',
    category: 'Cover Letter Studio',
    question: 'How do I create a cover letter?',
    answers: [
      'Open the Cover Letter section from the top navigation. Start with New Cover Letter (sample content), Start Blank, or pick one of the layouts in the Cover Letter Template Library below.',
      'Inside the editor, enter your sender contact details, recipient and company information, date, subject line, greeting, and rich-text letter blocks (opening, body paragraphs, closing, or custom blocks). You can also draw or upload a signature, adjust styling in the Design tab, and export as PDF or print.',
    ],
    link: { label: 'Open Cover Letter Studio', route: { page: 'cover-letter-builder' } },
  },
  {
    id: 'faq-11',
    number: 'Q11',
    category: 'Cover Letter Studio',
    question: 'Can I create multiple cover letters for different companies?',
    answers: [
      'Yes. Every cover letter is saved as its own document. From the Cover Letter Studio or My Documents, you can create new letters, duplicate an existing one, rename each copy for a target company, and delete versions you no longer need.',
    ],
  },
  {
    id: 'faq-12',
    number: 'Q12',
    category: 'Cover Letter Studio',
    question: 'Can I match my cover letter design with my resume?',
    answers: [
      'Yes. When you have at least one saved resume or CV, the Cover Letter editor shows a Match Saved Resume / CV card in the Content panel with two separate actions:',
      'Apply Matching Design copies visual styling only—body and heading fonts, text/muted/accent/heading/link colors, page/sidebar/header background and text colors, and border/divider colors and styles. It does not change your personal info, recipient details, subject, greeting, or letter text.',
      'Copy Sender Info copies your personal contact details (full name, professional title, email, phone, address, website, LinkedIn, GitHub, and portfolio) and fills the signature text only if it is currently blank. It does not change your design settings, recipient details, subject, greeting, or letter text.',
    ],
  },

  // Templates & Design (Q13–Q16)
  {
    id: 'faq-13',
    number: 'Q13',
    category: 'Templates',
    question: 'How do I find the right template?',
    answers: [
      'In the Template Gallery, use the search bar along with filters for document type (Resume, CV, Cover Letter), category, layout structure, recommended page count (1-page or multi-page), and ATS-friendly compatibility. You can preview any template closely and compare templates side by side.',
      'In the Cover Letter Studio template library, you can also sort templates by Recommended, Name (A–Z), Single-Column First, or Two-Column First, and filter by category tabs.',
    ],
    link: { label: 'Browse Templates', route: { page: 'templates' } },
  },
  {
    id: 'faq-14',
    number: 'Q14',
    category: 'Design Studio',
    question: 'Can I customize template colors and fonts?',
    answers: [
      'Yes. Open the Design tab in the right sidebar of the editor to apply one-click Design Presets or adjust Typography (font pairings, body and heading font families, sizes, and weights), Colors (text, muted, accent, heading, link, background, header, and sidebar colors plus preset palettes), Layout (columns, sidebar width, header style, date placement, skill display, alignment, and icons), Spacing, and Borders & Dividers.',
      'Use the Page tab for paper size (A4, US Letter, Legal, or Custom), orientation, margins, headers, footers, and page numbering. Click Reset to Defaults inside Design to return to the current template’s default styling without deleting your text.',
    ],
  },
  {
    id: 'faq-15',
    number: 'Q15',
    category: 'Design Studio',
    question: 'Can I upload my profile photo or signature?',
    answers: [
      'Yes. Open the Media tab in the editor (or use the upload buttons in the Content panel). Profile photos and extra logos accept PNG, JPEG, or WebP files up to 5 MB and include cropping, zoom, rotation, aspect ratio (1:1, 4:5, 16:9, or free), shape, border, size, and offset controls.',
      'For signatures, you can draw directly on the signature canvas with selectable ink color and stroke width, or upload a PNG, JPEG, or WebP image up to 5 MB (WebP signatures are converted to PNG automatically for PDF export). You can adjust signature alignment, width, and position offset.',
      'Logos and additional images can be placed at Top Right, Top Left, Bottom Left, or Bottom Right.',
    ],
  },
  {
    id: 'faq-16',
    number: 'Q16',
    category: 'Templates',
    question: 'Will changing a template delete my existing information?',
    answers: [
      'No. Changing templates replaces layout and styling configuration while keeping your written content, personal details, custom sections, profile photo, and signature.',
      'However, switching between single-column and two-column structures or very compact and spacious templates can alter pagination, line breaks, and column placement—so check the preview and adjust margins or page breaks if needed.',
    ],
  },

  // Saving & Draft Recovery (Q17–Q20)
  {
    id: 'faq-17',
    number: 'Q17',
    category: 'Saving & Draft Recovery',
    question: 'Does FOLIOVERSE automatically save my work?',
    answers: [
      'Yes. Changes save automatically as you edit. While a save is pending, FOLIOVERSE also keeps a temporary recovery copy and clears it once saving finishes.',
      'Autosave depends on available browser storage and permissions. Private browsing modes, strict storage limits, or full disk space can prevent saving—always check the save status indicator in the top toolbar.',
    ],
  },
  {
    id: 'faq-18',
    number: 'Q18',
    category: 'Saving & Draft Recovery',
    question: 'What happens if I accidentally close my browser?',
    answers: [
      'When you reopen FOLIOVERSE in the same browser, saved documents load automatically. If a newer unfinished draft was captured before the interruption, FOLIOVERSE restores it and displays a recovery notice without creating duplicates.',
      'Changes that never finished saving (for example, when browser storage is blocked or full, or if a document is too large for a temporary recovery copy) cannot be restored after closing the tab. If your browser asks before leaving the page, stay open until the toolbar shows Saved or export a JSON backup.',
    ],
  },
  {
    id: 'faq-19',
    number: 'Q19',
    category: 'Saving & Draft Recovery',
    question: 'Can I continue editing a document later?',
    answers: [
      'Yes. Visit My Documents to see all saved resumes, CVs, and cover letters sorted by last modified time. Blank or unfinished documents are labeled Draft, and recently recovered drafts are labeled Recovered. Click Open to resume editing, and your last editor tabs, zoom level, and page indicator are restored where practical.',
    ],
    link: { label: 'Go to My Documents', route: { page: 'documents' } },
  },
  {
    id: 'faq-20',
    number: 'Q20',
    category: 'Saving & Draft Recovery',
    question: 'What should I do if autosave fails?',
    answers: [
      'If saving fails, the top editor toolbar changes to Save failed or Storage unavailable and shows an alert—FOLIOVERSE never displays Saved unless the write actually succeeds. Your latest edits stay in memory while the tab remains open.',
      'Click the Save failed / Storage unavailable button or press Ctrl+S / Cmd+S to retry. Stay in the current tab while saving is failing, export a JSON backup or PDF to keep a copy of your work, free browser storage or remove oversized images, then retry saving.',
    ],
  },

  // PDF Export & Printing (Q21–Q25)
  {
    id: 'faq-21',
    number: 'Q21',
    category: 'PDF Export & Printing',
    question: 'How do I download my resume as a PDF?',
    answers: [
      'Click Export PDF in the editor toolbar (or use the Export PDF icon on any document card in My Documents or Cover Letter Studio). In the Export & Print dialog, confirm your page size, orientation, page range, headers/footers, page numbers, and background graphics toggle.',
      'Click Export Vector PDF to download a selectable-text PDF generated directly in your browser. If there are validation issues (such as invalid custom dimensions or unsupported characters), the dialog lists them before you export.',
    ],
  },
  {
    id: 'faq-22',
    number: 'Q22',
    category: 'PDF Export & Printing',
    question: 'What is the difference between Vector PDF Export and Print / Save as PDF?',
    answers: [
      'Export Vector PDF builds a downloadable PDF file with selectable, searchable text and clickable hyperlinks using standard PDF fonts (Helvetica, Times-Roman, or Courier). It avoids browser print headers/footers and supports page ranges (such as 1-2 or 1, 3).',
      'Print / Save as PDF opens your browser’s native print dialog using the exact rendered page layout at 1:1 scale. It preserves exact web/system fonts and broader international scripts, symbols, and emojis.',
      'Choose Export Vector PDF for quick direct downloads of Latin-script resumes and CVs. Choose Print / Save as PDF whenever exact font matching or non-Latin characters matter.',
    ],
  },
  {
    id: 'faq-23',
    number: 'Q23',
    category: 'PDF Export & Printing',
    question: 'Why does my exported PDF look different from the editor preview?',
    answers: [
      'Direct Vector PDF export uses standard PDF fonts (mapped to Helvetica, Times-Roman, or Courier), so line wrapping, spacing, page breaks, and web font appearance can differ slightly from the editor preview.',
      'To match the preview as closely as possible, click Print / Save as PDF in the Export modal, enable Background graphics in your browser print dialog if your template uses colored banners or sidebars, disable browser headers/footers, and set margins to match your document setup.',
    ],
  },
  {
    id: 'faq-24',
    number: 'Q24',
    category: 'PDF Export & Printing',
    question: 'Can I export a multi-page CV?',
    answers: [
      'Yes. Both Export Vector PDF and Print / Save as PDF support multi-page resumes and CVs. Inside the editor, enable page numbers in the Page tab, use the scissors icon on any section to insert a manual page break before it, and verify the pagination in Print Preview before exporting.',
      'When using Export Vector PDF, you can export all pages ("all") or specific pages such as "1-2" or "1, 3".',
    ],
  },
  {
    id: 'faq-25',
    number: 'Q25',
    category: 'PDF Export & Printing',
    question: 'Why are some special characters or fonts not appearing correctly in vector PDF export?',
    answers: [
      'Direct Vector PDF export does not embed custom web fonts; it maps your selected font families to standard PDF fonts (Helvetica, Times-Roman, or Courier), which use WinAnsi encoding.',
      'Common punctuation (smart quotes, dashes, ellipsis, arrows, euro sign) is converted automatically, while unsupported scripts or emoji (such as Cyrillic, Greek, Arabic, Devanagari, CJK, or emoji) are omitted and flagged in the Export dialog warning.',
      'To preserve exact custom fonts and all international scripts or symbols, use Print / Save as PDF instead.',
    ],
  },

  // Documents, Backups & Privacy (Q26–Q30)
  {
    id: 'faq-26',
    number: 'Q26',
    category: 'Documents & Backups',
    question: 'Can I create a backup of my documents?',
    answers: [
      'Yes. Open My Documents and click Backup All (JSON) to download a single JSON file containing all saved documents. You can also export an individual document as JSON using the download icon on its row or card.',
      'Keeping a JSON backup is recommended before clearing browser data, switching devices, or making major edits.',
    ],
    link: { label: 'Back Up in My Documents', route: { page: 'documents' } },
  },
  {
    id: 'faq-27',
    number: 'Q27',
    category: 'Documents & Backups',
    question: 'How can I restore a document from a JSON backup?',
    answers: [
      'Open My Documents (or the Cover Letter Studio) and click Import JSON. Select a FOLIOVERSE JSON backup file (up to 20 MB). Legacy backups exported under the previous FOLIOFORGE name are also accepted.',
      'Imported files are validated and sanitized—corrupt JSON, invalid structures, and unsafe URLs/HTML are rejected or stripped before saving.',
    ],
  },
  {
    id: 'faq-28',
    number: 'Q28',
    category: 'Documents & Backups',
    question: 'What happens if I clear my browser data?',
    answers: [
      'Clearing site data or browser storage permanently deletes all saved documents, drafts, and default preferences in this browser. Using a private browsing window has the same effect once the window closes.',
      'Always export a JSON backup from My Documents before clearing browser data.',
    ],
  },
  {
    id: 'faq-29',
    number: 'Q29',
    category: 'Privacy & Troubleshooting',
    question: 'Are my documents uploaded to an external server?',
    answers: [
      'No. Your documents, personal details, photos, and signatures stay in this browser and are not uploaded to a server.',
      'Your work only leaves your device when you choose to export a PDF, print, or save a JSON backup.',
    ],
  },
  {
    id: 'faq-30',
    number: 'Q30',
    category: 'Privacy & Troubleshooting',
    question: 'Which browsers are supported?',
    answers: [
      'FOLIOVERSE supports current versions of Google Chrome, Microsoft Edge, Mozilla Firefox, and Safari on desktop and mobile.',
      'For reliable saving, image cropping, and printing, keep your browser updated and allow site storage.',
    ],
  },

  // Troubleshooting (Q31–Q35)
  {
    id: 'faq-31',
    number: 'Q31',
    category: 'Privacy & Troubleshooting',
    question: 'My PDF is not downloading. What should I do?',
    answers: [
      'Check the Export dialog for any red validation errors (such as invalid custom page dimensions or an out-of-range page selection) and fix them first.',
      'Confirm that any uploaded photo, signature, or logo is PNG or JPEG (non-PNG/JPEG formats trigger a warning and may be skipped). Check whether your browser blocked the automatic download, try a smaller image, or click Print / Save as PDF as an alternative.',
    ],
  },
  {
    id: 'faq-32',
    number: 'Q32',
    category: 'Privacy & Troubleshooting',
    question: 'The Print button is not opening the print dialog. What should I check?',
    answers: [
      'Make sure you click Print / Save as PDF directly from the Export modal or Print button in the editor (browsers can ignore print calls that do not come directly from a user click).',
      'If your browser blocks printing inside an embedded view, or if a previous print dialog is still open or cancelled, close any open modal, wait a moment, and try again. Ensure popups/printing are not restricted by browser extensions or enterprise policies, or use Export Vector PDF instead.',
    ],
  },
  {
    id: 'faq-33',
    number: 'Q33',
    category: 'Privacy & Troubleshooting',
    question: 'My uploaded image is not appearing. What should I do?',
    answers: [
      'Verify that the file is PNG, JPEG, or WebP and no larger than 5 MB—larger or unsupported files are rejected with an error message inside the upload modal. Corrupted files also fail to load.',
      'If you uploaded a photo or logo, make sure you click the save/apply button inside the crop modal, and check that the selected template supports displaying a photo (or adjust Photo Placement in the Design tab). For direct Vector PDF export, PNG and JPEG images embed most reliably.',
    ],
  },
  {
    id: 'faq-34',
    number: 'Q34',
    category: 'Privacy & Troubleshooting',
    question: 'My document is not appearing in My Documents. What should I do?',
    answers: [
      'First check the filter tabs (All, Resumes, CVs, Cover Letters) and clear the search box in My Documents.',
      'Confirm you are opening FOLIOVERSE in the same browser and same site address (URL) where you created the document—browser storage is separate per browser and per profile/incognito session. If autosave failed while editing, check for a Save failed banner or warning notice, and if you exported a JSON backup earlier, use Import JSON to restore it.',
    ],
  },
  {
    id: 'faq-35',
    number: 'Q35',
    category: 'Privacy & Troubleshooting',
    question: 'Can I use FOLIOVERSE on mobile?',
    answers: [
      'Yes. On smaller screens, the editor switches to a tabbed workspace with Content, Preview, and Design views so you can edit text, switch templates, inspect your document, save, print, and export PDFs from a phone or tablet.',
      'Keep in mind that complex multi-column layout checks, drag-and-drop reordering, and fine spacing adjustments are more comfortable on a larger desktop screen. On touch devices, use the up and down arrow controls on sections and entries for reliable reordering.',
    ],
  },
];

export const STEP_GUIDES: StepGuide[] = [
  {
    id: 'guide-first-resume',
    title: 'Creating your first resume',
    summary: 'Go from blank page or sample layout to an exported PDF.',
    steps: [
      'Open Resume in the top navigation bar.',
      'Select Start New Resume (Sample Data) to see a populated layout, or Start Blank to type from scratch.',
      'Update Personal Information (name, title, email, phone, location, and links) in the Content tab.',
      'Edit, reorder, add, or hide sections such as Professional Summary, Work Experience, Education, and Skills.',
      'Adjust fonts, colors, layout, and margins in the Design and Page tabs.',
      'Confirm the toolbar shows Saved, then click Export PDF or Print to download your file.',
    ],
    link: { label: 'Open Resume Builder', route: { page: 'resume-builder' } },
  },
  {
    id: 'guide-create-cv',
    title: 'Creating a CV',
    summary: 'Build a multi-page academic, research, clinical, or executive CV.',
    steps: [
      'Open CV in the top navigation bar and pick a starter template or click Start Blank.',
      'Add detailed sections suited to your field—such as Publications, Teaching, Courses, Certifications, Grants, Awards, and References.',
      'Open the Page tab to select A4 or US Letter and enable Page Numbers for multi-page readability.',
      'Use the scissors icon on any section card to insert a manual page break before a section that should start at the top of a new page.',
      'Check pagination in Print Preview before exporting.',
    ],
    link: { label: 'Open CV Builder', route: { page: 'cv-builder' } },
  },
  {
    id: 'guide-cover-letter',
    title: 'Creating a cover letter',
    summary: 'Write a structured letter with sender/recipient blocks and signature.',
    steps: [
      'Open Cover Letter in the top navigation bar.',
      'Click New Cover Letter, Start Blank, or choose a template from the Cover Letter Template Library.',
      'Fill in your sender contact details, date, recipient name/title, company details, subject line, and greeting.',
      'Write or reorder your letter blocks (Opening, Body Paragraphs, Closing, or Custom Block) using the rich text toolbar.',
      'Optional: add a drawn or uploaded signature in the Media tab and export as PDF or Print.',
    ],
    link: { label: 'Open Cover Letter Studio', route: { page: 'cover-letter-builder' } },
  },
  {
    id: 'guide-multiple-versions',
    title: 'Building multiple job-specific resume versions',
    summary: 'Keep a master resume and tailor separate copies for each application.',
    steps: [
      'Open My Documents from the navigation bar.',
      'Find your base resume and click the Duplicate icon on its row.',
      'Click the Rename icon to label the copy clearly (for example, role or company name).',
      'Open the duplicate and adjust the Professional Summary, Skills, or bullet points to match that job posting.',
      'Export the tailored copy without changing your original master resume.',
    ],
    link: { label: 'Open My Documents', route: { page: 'documents' } },
  },
  {
    id: 'guide-switch-templates',
    title: 'Switching and customizing templates',
    summary: 'Try different layouts while keeping your written content intact.',
    steps: [
      'Open any document inside the editor.',
      'Switch the left sidebar to the Templates tab and click another template to apply it immediately.',
      'Review the preview to confirm headings, columns, and page breaks look balanced.',
      'Open the Design tab on the right to fine-tune font pairings, colors, spacing, dividers, or column widths.',
      'Use Reset to Defaults in the Design tab anytime to restore the template’s original visual settings without losing text.',
    ],
    link: { label: 'Browse Templates', route: { page: 'templates' } },
  },
  {
    id: 'guide-match-cover-letter',
    title: 'Matching a resume with a cover letter',
    summary: 'Sync visual styles and optionally copy sender details.',
    steps: [
      'Make sure you have at least one saved resume or CV in My Documents.',
      'Open your cover letter in the editor and scroll to Match Saved Resume / CV in the Content panel.',
      'Select your target resume or CV from the dropdown.',
      'Click Apply Matching Design to copy its fonts, colors, background/header/sidebar shades, and border/divider styles (your text stays untouched).',
      'Click Copy Sender Info only if you also want to copy your personal contact details into the letter header.',
    ],
    link: { label: 'Open Cover Letter Studio', route: { page: 'cover-letter-builder' } },
  },
  {
    id: 'guide-media-upload',
    title: 'Uploading profile photos and signatures',
    summary: 'Add cropped headshots, drawn/uploaded signatures, and logos.',
    steps: [
      'Open your document in the editor and select the Media tab on the right panel.',
      'For a profile photo, click Upload & Crop Photo, select a PNG, JPEG, or WebP file (max 5 MB), adjust zoom/rotation/aspect ratio, and save.',
      'Adjust photo shape, size, border radius, border color, and offset sliders right below the preview.',
      'For a signature, click Draw or Upload Signature to draw on the canvas or upload PNG, JPEG, or WebP (max 5 MB).',
      'To add a badge or logo, click Add Logo or Badge Image and choose Top/Bottom Left or Right placement.',
    ],
  },
  {
    id: 'guide-save-recover',
    title: 'Saving and recovering unfinished documents',
    summary: 'Verify autosave status and handle interrupted sessions.',
    steps: [
      'As you type, watch the save status indicator in the top toolbar move from Saving... to Saved.',
      'Press Ctrl+S / Cmd+S anytime to trigger an immediate manual save.',
      'If a tab closes abruptly, reopen FOLIOVERSE in the same browser—any newer unfinished recovery copy is restored automatically and marked Recovered.',
      'If you see Save failed or Storage unavailable, keep the tab open, resolve storage limits, and click the status button to retry.',
      'Visit My Documents to spot Draft badges and continue editing unfinished files.',
    ],
    link: { label: 'Check My Documents', route: { page: 'documents' } },
  },
  {
    id: 'guide-export-pdf',
    title: 'Exporting high-quality PDFs',
    summary: 'Download selectable-text vector PDFs with validation checks.',
    steps: [
      'Click Export PDF in the editor toolbar (or on a document card in My Documents).',
      'Choose Page Size (A4, US Letter, Legal, or Custom), Orientation, and Page Range (for example, all or 1-2).',
      'Toggle Page Numbers, Running Headers & Footers, and Background Graphics as needed.',
      'Review the Font Handling summary and any warning badges for unsupported characters or image formats.',
      'Click Export Vector PDF to download the file.',
    ],
  },
  {
    id: 'guide-browser-print',
    title: 'Using browser Print / Save as PDF',
    summary: 'Preserve exact web fonts, colors, and international characters.',
    steps: [
      'Click Print in the editor toolbar or open Export PDF and click Print / Save as PDF.',
      'In your browser’s print dialog, select Save as PDF as the destination.',
      'Match the paper size and orientation to your document settings.',
      'Turn on Background graphics if your template uses colored headers or sidebars.',
      'Turn off browser-added headers/footers (URL, date) so only your document content prints.',
    ],
  },
  {
    id: 'guide-json-backup',
    title: 'Creating and restoring JSON backups',
    summary: 'Protect your documents or move them to another browser/device.',
    steps: [
      'Open My Documents from the top navigation.',
      'Click Backup All (JSON) to download a complete backup file of every saved document.',
      'To restore or transfer, open My Documents on the target browser and click Import JSON.',
      'Select your .json backup file (max 20 MB). FOLIOVERSE validates the file and adds the imported documents.',
      'Confirm the imported resumes, CVs, or cover letters appear in your list and open properly.',
    ],
    link: { label: 'Open My Documents', route: { page: 'documents' } },
  },
];

export function filterFaqItems(
  items: FaqItem[],
  query: string,
  category: HelpCategory | 'All'
): FaqItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (!q) return true;
    const haystack = [item.number, item.category, item.question, ...item.answers]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
