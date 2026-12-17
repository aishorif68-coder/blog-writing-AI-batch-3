import type { AIToolDefinition, SiteContentConfig, SubscriptionPlan, ToolCategory } from './types.ts';

export const TOOL_CATEGORIES: ToolCategory[] = [
  'AI Writing Tools',
  'SEO Tools',
  'Marketing Tools',
  'Social Media Tools',
  'E-commerce Tools',
  'Creative Tools',
];

const TONE_OPTIONS = [
  'Professional',
  'Conversational',
  'Persuasive',
  'Authoritative',
  'Friendly',
  'Concise',
];

const LANGUAGE_OPTIONS = ['English', 'Spanish', 'French', 'German', 'Portuguese', 'Italian'];

export const AI_TOOLS: AIToolDefinition[] = [
  // A. AI Writing Tools
  {
    id: 'blog-post-generator',
    name: 'Blog Post Generator',
    description: 'Create full-length, structured blog articles with SEO headings and meta descriptions.',
    category: 'AI Writing Tools',
    iconName: 'FileText',
    defaultCreditCost: 3,
    featured: true,
    fields: [
      { name: 'topic', label: 'Blog Topic', type: 'text', placeholder: 'e.g., How Remote Teams Improve Async Documentation', required: true },
      { name: 'audience', label: 'Target Audience', type: 'text', placeholder: 'e.g., SaaS product managers and engineering leads', required: true },
      { name: 'tone', label: 'Writing Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Professional', required: true },
      { name: 'language', label: 'Language', type: 'select', options: LANGUAGE_OPTIONS, defaultValue: 'English', required: true },
      { name: 'wordCount', label: 'Target Word Count', type: 'select', options: ['500 words', '800 words', '1200 words', '1600 words'], defaultValue: '800 words', required: true },
      { name: 'keywords', label: 'SEO Keywords', type: 'text', placeholder: 'e.g., async communication, remote team handbook, documentation', required: false },
    ],
    systemInstruction:
      'You are an expert editorial content strategist. Write a complete, publication-ready blog post formatted in clean Markdown. Include: 1) an SEO-friendly H1 title, 2) a compelling introduction, 3) structured H2 and H3 subheadings with detailed paragraphs, 4) a clear conclusion with a takeaway, and 5) a suggested Meta Description at the end.',
  },
  {
    id: 'article-writer',
    name: 'Article Writer',
    description: 'Draft in-depth editorial articles backed by clear arguments and logical structure.',
    category: 'AI Writing Tools',
    iconName: 'Newspaper',
    defaultCreditCost: 3,
    featured: false,
    fields: [
      { name: 'title', label: 'Article Angle or Title', type: 'text', placeholder: 'e.g., The Economics of Circular Packaging in Retail', required: true },
      { name: 'keyPoints', label: 'Key Points to Cover', type: 'textarea', placeholder: 'List main arguments, facts, or sections to include...', required: true },
      { name: 'tone', label: 'Writing Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Authoritative', required: true },
      { name: 'language', label: 'Language', type: 'select', options: LANGUAGE_OPTIONS, defaultValue: 'English', required: true },
    ],
    systemInstruction:
      'You are a senior long-form journalist. Write a cohesive, well-paced editorial article in Markdown with an engaging headline, strong narrative transitions, analytical depth, and a crisp closing insight.',
  },
  {
    id: 'paragraph-writer',
    name: 'Paragraph Writer',
    description: 'Generate focused, high-clarity paragraphs for essays, reports, or landing sections.',
    category: 'AI Writing Tools',
    iconName: 'AlignLeft',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'topic', label: 'Paragraph Topic', type: 'textarea', placeholder: 'Describe the main idea or claim for this paragraph...', required: true },
      { name: 'tone', label: 'Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Professional', required: true },
      { name: 'length', label: 'Length', type: 'select', options: ['Short (60-90 words)', 'Medium (120-160 words)', 'Detailed (200+ words)'], defaultValue: 'Medium (120-160 words)', required: true },
    ],
    systemInstruction:
      'Write a crisp, cohesive, well-structured paragraph (or two short connected paragraphs if Detailed is selected) with a strong topic sentence, supporting detail, and clear flow.',
  },
  {
    id: 'content-rewriter',
    name: 'Content Rewriter',
    description: 'Refresh existing copy for clarity, originality, and sharper tone without losing meaning.',
    category: 'AI Writing Tools',
    iconName: 'RefreshCw',
    defaultCreditCost: 2,
    featured: true,
    fields: [
      { name: 'sourceText', label: 'Original Content', type: 'textarea', placeholder: 'Paste the text you want rewritten...', required: true },
      { name: 'tone', label: 'Target Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Professional', required: true },
      { name: 'goal', label: 'Rewrite Focus', type: 'select', options: ['Improve clarity & flow', 'Make more persuasive', 'Simplify for broader readers', 'Make more concise'], defaultValue: 'Improve clarity & flow', required: true },
    ],
    systemInstruction:
      'Rewrite the provided content while preserving all factual meaning. Eliminate fluff, tighten sentence cadence, and match the requested tone and rewrite goal.',
  },
  {
    id: 'text-summarizer',
    name: 'Text Summarizer',
    description: 'Distill long reports, transcripts, or articles into crisp executive takeaways.',
    category: 'AI Writing Tools',
    iconName: 'ListCollapse',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'sourceText', label: 'Text to Summarize', type: 'textarea', placeholder: 'Paste an article, report, or meeting transcript...', required: true },
      { name: 'format', label: 'Output Format', type: 'select', options: ['Bullet Takeaways', 'Executive Paragraph', 'Key Insights + Action Items'], defaultValue: 'Key Insights + Action Items', required: true },
    ],
    systemInstruction:
      'Summarize the provided text accurately without inventing facts. Format strictly according to the requested Output Format in clean Markdown.',
  },
  {
    id: 'grammar-checker',
    name: 'Grammar Checker',
    description: 'Fix grammar, punctuation, syntax, and awkward phrasing with an explanation of edits.',
    category: 'AI Writing Tools',
    iconName: 'CheckCheck',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'sourceText', label: 'Text to Proofread', type: 'textarea', placeholder: 'Paste text to check grammar and style...', required: true },
      { name: 'style', label: 'Style Standard', type: 'select', options: ['US English', 'UK English', 'Academic / Formal', 'Business Casual'], defaultValue: 'US English', required: true },
    ],
    systemInstruction:
      'Proofread and correct grammar, spelling, punctuation, and clarity in the text. Return: 1) **Corrected Version**, and 2) **Key Improvements** as a concise bulleted list.',
  },
  {
    id: 'sentence-expander',
    name: 'Sentence Expander',
    description: 'Turn brief notes or single sentences into richer, persuasive, context-filled prose.',
    category: 'AI Writing Tools',
    iconName: 'Maximize2',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'sentence', label: 'Short Sentence or Bullet', type: 'textarea', placeholder: 'e.g., Our tool saves marketing teams 6 hours every week.', required: true },
      { name: 'tone', label: 'Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Persuasive', required: true },
    ],
    systemInstruction:
      'Expand the provided sentence into three distinct, well-crafted variations ranging from concise elaboration to detailed narrative prose.',
  },
  {
    id: 'conclusion-generator',
    name: 'Conclusion Generator',
    description: 'Write memorable closing paragraphs with clear next steps and calls to action.',
    category: 'AI Writing Tools',
    iconName: 'Flag',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'summary', label: 'Article Summary or Main Points', type: 'textarea', placeholder: 'Summarize what your post or essay covered...', required: true },
      { name: 'cta', label: 'Desired Call to Action (Optional)', type: 'text', placeholder: 'e.g., Subscribe to our weekly teardown newsletter', required: false },
    ],
    systemInstruction:
      'Generate two strong conclusion options: one editorial wrap-up and one conversion-focused closing incorporating the call to action if provided.',
  },
  {
    id: 'email-writer',
    name: 'Email Writer',
    description: 'Draft crisp outreach, customer follow-ups, announcements, and executive emails.',
    category: 'AI Writing Tools',
    iconName: 'Mail',
    defaultCreditCost: 2,
    featured: true,
    fields: [
      { name: 'purpose', label: 'Email Purpose', type: 'textarea', placeholder: 'e.g., Follow up with a B2B prospect after a product demo...', required: true },
      { name: 'recipient', label: 'Recipient Role', type: 'text', placeholder: 'e.g., VP of Marketing', required: true },
      { name: 'tone', label: 'Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Professional', required: true },
      { name: 'cta', label: 'Desired Action', type: 'text', placeholder: 'e.g., Book a 15-minute implementation review', required: false },
    ],
    systemInstruction:
      'Write a polished email including 2 subject line options, a concise body tailored to the recipient role, and a natural sign-off.',
  },
  {
    id: 'product-description-generator',
    name: 'Product Description Generator',
    description: 'Turn product specs into benefit-led descriptions ready for catalogs and brochures.',
    category: 'AI Writing Tools',
    iconName: 'Package',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'e.g., AeroDesk Modular Standing Frame', required: true },
      { name: 'features', label: 'Key Features & Specs', type: 'textarea', placeholder: 'Dual motors, 3-stage steel legs, memory keypad, 10-year warranty...', required: true },
      { name: 'tone', label: 'Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Persuasive', required: true },
    ],
    systemInstruction:
      'Create a structured product description with a punchy opening hook, a persuasive narrative paragraph, and 4-5 benefit-focused bullet points.',
  },

  // B. SEO Tools
  {
    id: 'seo-blog-writer',
    name: 'SEO Blog Writer',
    description: 'Produce search-optimized long-form articles structured around primary and secondary keywords.',
    category: 'SEO Tools',
    iconName: 'Search',
    defaultCreditCost: 4,
    featured: true,
    fields: [
      { name: 'primaryKeyword', label: 'Primary Keyword', type: 'text', placeholder: 'e.g., B2B SaaS onboarding checklist', required: true },
      { name: 'secondaryKeywords', label: 'Secondary Keywords', type: 'text', placeholder: 'e.g., customer activation, time to value, user retention', required: false },
      { name: 'audience', label: 'Search Audience', type: 'text', placeholder: 'e.g., SaaS founders and customer success leaders', required: true },
      { name: 'wordCount', label: 'Length', type: 'select', options: ['900 words', '1300 words', '1800 words'], defaultValue: '1300 words', required: true },
    ],
    systemInstruction:
      'You are an SEO content architect. Write a comprehensive search-optimized article in Markdown featuring an SEO H1, natural keyword placement, clear H2/H3 hierarchy, scannable lists, an FAQ mini-section, and a Meta Title + Meta Description.',
  },
  {
    id: 'seo-title-generator',
    name: 'SEO Title Generator',
    description: 'Generate high-CTR title tags under 60 characters optimized for search intent.',
    category: 'SEO Tools',
    iconName: 'Heading',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'topic', label: 'Page Topic', type: 'text', placeholder: 'e.g., Automated Invoice Reconciliation Software', required: true },
      { name: 'keyword', label: 'Target Keyword', type: 'text', placeholder: 'e.g., invoice reconciliation', required: true },
    ],
    systemInstruction:
      'Generate 10 distinct, high-CTR SEO title tag options (aiming for 50-60 characters each) with character counts noted in parentheses.',
  },
  {
    id: 'meta-description-generator',
    name: 'Meta Description Generator',
    description: 'Write compelling 140-155 character meta descriptions that earn clicks in SERPs.',
    category: 'SEO Tools',
    iconName: 'FileCode',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'pageTitle', label: 'Page Title or Topic', type: 'text', placeholder: 'e.g., Enterprise Cloud Backup Comparison Guide', required: true },
      { name: 'keyword', label: 'Primary Keyword', type: 'text', placeholder: 'e.g., enterprise cloud backup', required: true },
      { name: 'valueProp', label: 'Key Value Proposition', type: 'textarea', placeholder: 'Compare encryption, recovery SLA, and pricing across 6 providers...', required: true },
    ],
    systemInstruction:
      'Write 5 compelling meta descriptions between 135 and 155 characters each, naturally including the primary keyword and a clear call to action.',
  },
  {
    id: 'keyword-ideas-generator',
    name: 'Keyword Ideas Generator',
    description: 'Discover clustered long-tail keywords, questions, and commercial search terms.',
    category: 'SEO Tools',
    iconName: 'KeyRound',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'seedTopic', label: 'Seed Topic or Niche', type: 'text', placeholder: 'e.g., ergonomic home office equipment', required: true },
      { name: 'market', label: 'Target Industry / Region', type: 'text', placeholder: 'e.g., North America B2C & remote workers', required: false },
    ],
    systemInstruction:
      'Generate a structured keyword research table/list organized into: 1) Informational Long-Tail Keywords, 2) Commercial Comparison Keywords, 3) High-Intent Buyer Keywords, and 4) People-Also-Ask Questions.',
  },
  {
    id: 'seo-outline-generator',
    name: 'SEO Outline Generator',
    description: 'Build detailed H1/H2/H3 content briefs ready for writers or editorial teams.',
    category: 'SEO Tools',
    iconName: 'ListTree',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'keyword', label: 'Target Keyword', type: 'text', placeholder: 'e.g., zero trust network architecture', required: true },
      { name: 'audience', label: 'Reader Persona', type: 'text', placeholder: 'e.g., IT security directors', required: true },
    ],
    systemInstruction:
      'Create a comprehensive SEO content brief containing: Recommended Title, Search Intent, Target Word Count, Complete H2/H3 Outline with talking points under each heading, and Internal Linking suggestions.',
  },
  {
    id: 'faq-generator',
    name: 'FAQ Generator',
    description: 'Generate structured questions and concise answers for product pages and help centers.',
    category: 'SEO Tools',
    iconName: 'HelpCircle',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'subject', label: 'Product, Service, or Topic', type: 'textarea', placeholder: 'Describe your product, pricing, onboarding, or topic...', required: true },
      { name: 'count', label: 'Number of FAQs', type: 'select', options: ['5 FAQs', '8 FAQs', '12 FAQs'], defaultValue: '8 FAQs', required: true },
    ],
    systemInstruction:
      'Write clear, objection-handling FAQs formatted with bold questions and concise, trustworthy answers suitable for schema markup and landing pages.',
  },
  {
    id: 'search-intent-analyzer',
    name: 'Search Intent Analyzer',
    description: 'Classify query intent and map the exact content format and angle needed to rank.',
    category: 'SEO Tools',
    iconName: 'Compass',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'queries', label: 'Target Keywords (one per line)', type: 'textarea', placeholder: 'best crm for agencies\nhow to set up lead scoring\nhubspot vs pipedrive pricing', required: true },
    ],
    systemInstruction:
      'Analyze each keyword for primary search intent (Informational, Navigational, Commercial, or Transactional), expected SERP format, and recommended content angle.',
  },

  // C. Marketing Tools
  {
    id: 'facebook-ad-copy-generator',
    name: 'Facebook Ad Copy Generator',
    description: 'Create thumb-stopping primary text, headlines, and descriptions for Meta campaigns.',
    category: 'Marketing Tools',
    iconName: 'Megaphone',
    defaultCreditCost: 2,
    featured: true,
    fields: [
      { name: 'product', label: 'Product or Offer', type: 'text', placeholder: 'e.g., 14-day free trial of WriteGenius AI Pro', required: true },
      { name: 'audience', label: 'Target Audience', type: 'text', placeholder: 'e.g., Growth marketers & agency owners', required: true },
      { name: 'painPoint', label: 'Core Pain Point', type: 'textarea', placeholder: 'e.g., Spending hours writing ad variants and landing copy manually...', required: true },
    ],
    systemInstruction:
      'Generate 3 distinct Meta/Facebook ad variations (Pain-Agitate-Solve, Outcome-Led, and Social-Proof angle). Each must include Primary Text, Headline, Link Description, and Suggested CTA.',
  },
  {
    id: 'google-ads-copy-generator',
    name: 'Google Ads Copy Generator',
    description: 'Generate Responsive Search Ad headlines (30 chars) and descriptions (90 chars).',
    category: 'Marketing Tools',
    iconName: 'MousePointerClick',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'product', label: 'Product / Service', type: 'text', placeholder: 'e.g., Cloud Payroll for Distributed Teams', required: true },
      { name: 'keywords', label: 'Ad Group Keywords', type: 'text', placeholder: 'e.g., global payroll software, remote contractor payments', required: true },
      { name: 'usp', label: 'Key Differentiator', type: 'text', placeholder: 'e.g., Pay teams in 120+ countries in 1 click', required: true },
    ],
    systemInstruction:
      'Create Google Responsive Search Ad assets: 10 Headlines (strictly <= 30 characters each) and 4 Descriptions (strictly <= 90 characters each), including character counts.',
  },
  {
    id: 'sales-copy-generator',
    name: 'Sales Copy Generator',
    description: 'Write high-converting sales letters and campaign copy using proven persuasion frameworks.',
    category: 'Marketing Tools',
    iconName: 'TrendingUp',
    defaultCreditCost: 3,
    featured: false,
    fields: [
      { name: 'offer', label: 'Product / Offer Details', type: 'textarea', placeholder: 'Describe your product, price tier, guarantee, and core deliverable...', required: true },
      { name: 'framework', label: 'Copy Framework', type: 'select', options: ['PAS (Problem-Agitate-Solution)', 'AIDA (Attention-Interest-Desire-Action)', 'Before-After-Bridge'], defaultValue: 'PAS (Problem-Agitate-Solution)', required: true },
      { name: 'audience', label: 'Buyer Persona', type: 'text', placeholder: 'e.g., Independent e-commerce founders', required: true },
    ],
    systemInstruction:
      'Write persuasive, credible sales copy strictly following the chosen framework without hype clichés. Include concrete outcomes, objection handling, and a clear CTA.',
  },
  {
    id: 'landing-page-copywriter',
    name: 'Landing Page Copywriter',
    description: 'Draft complete wireframe copy: hero, value pillars, social proof blocks, and FAQ.',
    category: 'Marketing Tools',
    iconName: 'LayoutTemplate',
    defaultCreditCost: 3,
    featured: true,
    fields: [
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'e.g., PulseLedger Finance', required: true },
      { name: 'valueProp', label: 'Core Value Proposition', type: 'textarea', placeholder: 'Automated cash-flow forecasting and burn-rate alerts for startups...', required: true },
      { name: 'audience', label: 'Target Customer', type: 'text', placeholder: 'e.g., Seed to Series B CFOs and founders', required: true },
    ],
    systemInstruction:
      'Deliver structured landing page wireframe copy in Markdown: Hero (Headline, Subheadline, Primary CTA), 3 Core Capability Sections, Mechanism-to-Outcome Proof Section, and Final Conversion Block.',
  },
  {
    id: 'marketing-strategy-generator',
    name: 'Marketing Strategy Generator',
    description: 'Build an actionable 90-day go-to-market plan with channels, messaging, and KPIs.',
    category: 'Marketing Tools',
    iconName: 'Target',
    defaultCreditCost: 3,
    featured: false,
    fields: [
      { name: 'business', label: 'Business & Product Overview', type: 'textarea', placeholder: 'Describe your product, business model, and price point...', required: true },
      { name: 'goal', label: '90-Day Objective', type: 'text', placeholder: 'e.g., Acquire first 250 paying B2B subscribers', required: true },
      { name: 'budget', label: 'Monthly Marketing Budget Tier', type: 'select', options: ['Bootstrap (<$1k/mo)', 'Growth ($1k-$10k/mo)', 'Scale ($10k+/mo)'], defaultValue: 'Growth ($1k-$10k/mo)', required: true },
    ],
    systemInstruction:
      'Produce a practical 90-day marketing strategy covering Positioning & Messaging, Top 3 Acquisition Channels, Weekly Content & Campaign Cadence, and Measurable KPIs.',
  },
  {
    id: 'business-description-generator',
    name: 'Business Description Generator',
    description: 'Craft polished company bios for directories, pitch decks, and press kits.',
    category: 'Marketing Tools',
    iconName: 'Building2',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'companyName', label: 'Company Name', type: 'text', placeholder: 'e.g., Northstar Logistics AI', required: true },
      { name: 'whatYouDo', label: 'What Your Company Does', type: 'textarea', placeholder: 'Describe your products, customers, and core mission...', required: true },
    ],
    systemInstruction:
      'Write three tailored company descriptions: a 1-sentence elevator pitch, a 60-word directory profile, and a 150-word press boilerplate.',
  },
  {
    id: 'brand-slogan-generator',
    name: 'Brand Slogan Generator',
    description: 'Generate memorable taglines and positioning lines that anchor brand identity.',
    category: 'Marketing Tools',
    iconName: 'Award',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'e.g., WriteGenius AI', required: true },
      { name: 'essence', label: 'Brand Promise & Differentiator', type: 'textarea', placeholder: 'Fast, structured AI writing tools built for modern marketing teams...', required: true },
    ],
    systemInstruction:
      'Generate 12 original brand slogans grouped into 3 styles: Benefit-Driven, Bold Editorial, and Short & Rhythmic.',
  },

  // D. Social Media Tools
  {
    id: 'facebook-post-generator',
    name: 'Facebook Post Generator',
    description: 'Create engaging community posts designed to spark discussion and link clicks.',
    category: 'Social Media Tools',
    iconName: 'Share2',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'topic', label: 'Post Topic', type: 'textarea', placeholder: 'e.g., 3 lessons from scaling our newsletter to 25,000 readers...', required: true },
      { name: 'tone', label: 'Tone', type: 'select', options: TONE_OPTIONS, defaultValue: 'Conversational', required: true },
    ],
    systemInstruction:
      'Write 3 Facebook post variations with strong opening hooks, readable spacing, a discussion prompt, and 2-3 relevant hashtags.',
  },
  {
    id: 'instagram-caption-generator',
    name: 'Instagram Caption Generator',
    description: 'Write scroll-stopping Instagram captions with line breaks, hooks, and hashtag sets.',
    category: 'Social Media Tools',
    iconName: 'Instagram',
    defaultCreditCost: 1,
    featured: true,
    fields: [
      { name: 'visualTopic', label: 'Photo / Reel Subject', type: 'textarea', placeholder: 'Describe the photo, carousel, or reel topic...', required: true },
      { name: 'tone', label: 'Brand Voice', type: 'select', options: ['Editorial', 'Friendly', 'Bold', 'Minimalist', 'Educational'], defaultValue: 'Editorial', required: true },
    ],
    systemInstruction:
      'Write 3 Instagram caption options (Short Punchy, Carousel Storytelling, and Value-Packed Micro-Guide), each paired with a clean set of 8-10 targeted hashtags.',
  },
  {
    id: 'linkedin-post-generator',
    name: 'LinkedIn Post Generator',
    description: 'Craft high-reach B2B thought leadership posts with sharp hooks and takeaways.',
    category: 'Social Media Tools',
    iconName: 'Linkedin',
    defaultCreditCost: 2,
    featured: true,
    fields: [
      { name: 'insight', label: 'Core Insight or Story', type: 'textarea', placeholder: 'e.g., Why most SaaS onboarding emails fail in the first 48 hours...', required: true },
      { name: 'audience', label: 'Target Network', type: 'text', placeholder: 'e.g., SaaS founders, product marketers', required: true },
    ],
    systemInstruction:
      'Write 2 high-performing LinkedIn posts: one structured breakdown post and one founder/practitioner story post. Use crisp single-line hooks, clean spacing, and zero fluff.',
  },
  {
    id: 'youtube-description-generator',
    name: 'YouTube Description Generator',
    description: 'Write SEO-ready video descriptions with chapter timestamps and resource blocks.',
    category: 'Social Media Tools',
    iconName: 'Youtube',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'videoTitle', label: 'Video Title', type: 'text', placeholder: 'e.g., Complete Content Workflow with AI in 20 Minutes', required: true },
      { name: 'summary', label: 'What the Video Covers', type: 'textarea', placeholder: 'List key topics, steps, or timestamps...', required: true },
      { name: 'keywords', label: 'Target Keywords', type: 'text', placeholder: 'e.g., AI content workflow, SEO writing tips', required: false },
    ],
    systemInstruction:
      'Create a structured YouTube description featuring a keyword-rich opening 2-line hook, detailed overview, suggested chapter timestamp template, CTA block, and relevant tags.',
  },
  {
    id: 'youtube-title-generator',
    name: 'YouTube Title Generator',
    description: 'Generate curiosity-driven, searchable video titles without cheap clickbait.',
    category: 'Social Media Tools',
    iconName: 'Video',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'topic', label: 'Video Topic', type: 'text', placeholder: 'e.g., Auditing a slow Shopify store for higher conversion', required: true },
      { name: 'audience', label: 'Viewer Persona', type: 'text', placeholder: 'e.g., E-commerce store owners', required: false },
    ],
    systemInstruction:
      'Generate 10 compelling YouTube video titles across How-To, Case Study, Contrarian, and Listicle formats, keeping most under 65 characters.',
  },
  {
    id: 'tiktok-caption-generator',
    name: 'TikTok Caption Generator',
    description: 'Write snappy short-form captions and on-screen hook lines for TikTok.',
    category: 'Social Media Tools',
    iconName: 'Clapperboard',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'clipTopic', label: 'Video Clip Topic', type: 'textarea', placeholder: 'e.g., 3 copywriting tweaks that doubled our landing page signups', required: true },
    ],
    systemInstruction:
      'Provide 5 TikTok caption + on-screen hook pairs designed to maximize watch time and comments, plus 5 niche hashtags per option.',
  },
  {
    id: 'social-media-content-planner',
    name: 'Social Media Content Planner',
    description: 'Plan a full 2-week multi-channel social calendar with post themes and formats.',
    category: 'Social Media Tools',
    iconName: 'CalendarDays',
    defaultCreditCost: 3,
    featured: false,
    fields: [
      { name: 'brand', label: 'Brand / Product', type: 'text', placeholder: 'e.g., WriteGenius AI', required: true },
      { name: 'channels', label: 'Primary Channels', type: 'text', placeholder: 'e.g., LinkedIn, Instagram, YouTube Shorts', required: true },
      { name: 'pillar', label: 'Campaign Theme', type: 'textarea', placeholder: 'e.g., Launching our SEO Content Brief workflow for agencies', required: true },
    ],
    systemInstruction:
      'Create a structured 14-day multi-channel social media calendar table in Markdown with Day, Channel, Format, Hook/Topic, and Call to Action.',
  },

  // E. E-commerce Tools
  {
    id: 'product-title-generator',
    name: 'Product Title Generator',
    description: 'Create clear, keyword-rich product titles built for search and marketplace conversion.',
    category: 'E-commerce Tools',
    iconName: 'Tag',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'item', label: 'Product Details', type: 'text', placeholder: 'e.g., Insulated Stainless Steel Pour-Over Kettle 900ml Matte Black', required: true },
      { name: 'brand', label: 'Brand Name (Optional)', type: 'text', placeholder: 'e.g., Kanso Brew', required: false },
    ],
    systemInstruction:
      'Generate 8 clean, scannable e-commerce product titles optimized for both storefront readability and marketplace search.',
  },
  {
    id: 'product-description-writer',
    name: 'Product Description Writer',
    description: 'Craft persuasive storefront descriptions pairing sensory storytelling with specs.',
    category: 'E-commerce Tools',
    iconName: 'ShoppingBag',
    defaultCreditCost: 2,
    featured: true,
    fields: [
      { name: 'product', label: 'Product Name & Type', type: 'text', placeholder: 'e.g., Merino Wool Travel Hoodie', required: true },
      { name: 'specs', label: 'Materials, Sizing & Key Features', type: 'textarea', placeholder: '100% Australian merino, temperature regulating, hidden passport pocket...', required: true },
      { name: 'buyer', label: 'Ideal Customer', type: 'text', placeholder: 'e.g., Frequent flyers and minimalist travelers', required: true },
    ],
    systemInstruction:
      'Write a complete e-commerce PDP copy block: Headline, 2-paragraph editorial overview, 5 feature-to-benefit bullets, and a concise Care & Sizing note.',
  },
  {
    id: 'amazon-product-listing',
    name: 'Amazon Product Listing',
    description: 'Generate complete Amazon-ready Title, 5 Bullet Points, Description, and Backend Keywords.',
    category: 'E-commerce Tools',
    iconName: 'ShoppingCart',
    defaultCreditCost: 3,
    featured: false,
    fields: [
      { name: 'product', label: 'Product Name', type: 'text', placeholder: 'e.g., Under-Desk Cable Management Tray Steel 24-Inch', required: true },
      { name: 'features', label: 'Key Features & Dimensions', type: 'textarea', placeholder: 'No-drill clamp mount, holds 15 lbs, powder-coated steel, includes velcro ties...', required: true },
      { name: 'keywords', label: 'Target Search Terms', type: 'text', placeholder: 'e.g., desk cable organizer, wire management tray', required: true },
    ],
    systemInstruction:
      'Produce an Amazon-compliant product listing: 1) Keyword-rich Title (under 200 chars), 2) 5 capitalized-lead Bullet Points highlighting benefits, 3) Product Description, and 4) Backend Search Terms string.',
  },
  {
    id: 'ecommerce-seo-writer',
    name: 'E-commerce SEO Writer',
    description: 'Write category page intros and collection copy that rank without cluttering the grid.',
    category: 'E-commerce Tools',
    iconName: 'Store',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'collectionName', label: 'Collection / Category Name', type: 'text', placeholder: 'e.g., Ergonomic Task Chairs', required: true },
      { name: 'keywords', label: 'Target Keywords', type: 'text', placeholder: 'e.g., ergonomic office chair, lumbar support task chair', required: true },
    ],
    systemInstruction:
      'Write an e-commerce category page SEO package: Above-the-fold 45-word intro, Below-the-grid 250-word buying guide section, and Meta Title + Description.',
  },
  {
    id: 'product-benefits-generator',
    name: 'Product Benefits Generator',
    description: 'Translate dry technical specs into customer-facing benefits that drive purchases.',
    category: 'E-commerce Tools',
    iconName: 'CheckCircle2',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'specs', label: 'Technical Features', type: 'textarea', placeholder: 'IP67 waterproof, 40-hour battery, USB-C fast charge, 180g weight...', required: true },
    ],
    systemInstruction:
      'Convert each technical specification into a clear Feature -> Customer Benefit -> Real-World Use Case block.',
  },

  // F. Creative Tools
  {
    id: 'business-name-generator',
    name: 'Business Name Generator',
    description: 'Brainstorm brandable, domain-friendly company and product names with positioning notes.',
    category: 'Creative Tools',
    iconName: 'Briefcase',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'concept', label: 'Business Concept', type: 'textarea', placeholder: 'Describe your product, industry, and brand personality...', required: true },
      { name: 'style', label: 'Naming Style', type: 'select', options: ['Modern Compound', 'Abstract & Brandable', 'Descriptive & Trustworthy', 'Minimalist One-Word'], defaultValue: 'Modern Compound', required: true },
    ],
    systemInstruction:
      'Generate 12 distinct business name ideas organized with a brief rationale and suggested .com/.io naming variants.',
  },
  {
    id: 'story-generator',
    name: 'Story Generator',
    description: 'Craft engaging short stories, brand origin narratives, and illustrative parables.',
    category: 'Creative Tools',
    iconName: 'BookOpen',
    defaultCreditCost: 3,
    featured: false,
    fields: [
      { name: 'premise', label: 'Story Premise or Brand Narrative', type: 'textarea', placeholder: 'Describe the setting, protagonist, and central turning point...', required: true },
      { name: 'genre', label: 'Style / Genre', type: 'select', options: ['Brand Origin Story', 'Literary Short Fiction', 'Sci-Fi / Speculative', 'Documentary Vignette'], defaultValue: 'Brand Origin Story', required: true },
    ],
    systemInstruction:
      'Write a vivid, emotionally grounded story with concrete sensory details, clear pacing, and a resonant ending.',
  },
  {
    id: 'video-script-generator',
    name: 'Video Script Generator',
    description: 'Write scene-by-scene explainer, demo, or YouTube scripts with visual cues.',
    category: 'Creative Tools',
    iconName: 'Film',
    defaultCreditCost: 3,
    featured: true,
    fields: [
      { name: 'topic', label: 'Video Topic', type: 'text', placeholder: 'e.g., 2-Minute Product Walkthrough for WriteGenius AI', required: true },
      { name: 'duration', label: 'Target Duration', type: 'select', options: ['60 seconds', '2-3 minutes', '5-8 minutes'], defaultValue: '2-3 minutes', required: true },
      { name: 'audience', label: 'Audience', type: 'text', placeholder: 'e.g., Marketing teams evaluating AI writing software', required: true },
    ],
    systemInstruction:
      'Write a structured video script formatted in Markdown with Hook (0:00-0:15), numbered Scenes containing **[Visual Cue]** and **Narration**, and a clear Closing CTA.',
  },
  {
    id: 'ai-image-prompt-generator',
    name: 'AI Image Prompt Generator',
    description: 'Turn rough visual ideas into detailed lighting, lens, and composition prompts.',
    category: 'Creative Tools',
    iconName: 'Image',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'subject', label: 'Image Concept', type: 'textarea', placeholder: 'e.g., Minimalist ceramic skincare bottle on travertine stone', required: true },
      { name: 'style', label: 'Visual Medium', type: 'select', options: ['Commercial Photography', 'Architectural Render', 'Editorial Documentary', 'Clean Isometric Illustration'], defaultValue: 'Commercial Photography', required: true },
    ],
    systemInstruction:
      'Generate 4 detailed, copy-ready image generation prompts specifying subject, surface textures, lighting direction, camera/lens framing, color palette, and aspect ratio notes.',
  },
  {
    id: 'creative-idea-generator',
    name: 'Creative Idea Generator',
    description: 'Brainstorm campaign concepts, content series, lead magnets, and product angles.',
    category: 'Creative Tools',
    iconName: 'Lightbulb',
    defaultCreditCost: 2,
    featured: false,
    fields: [
      { name: 'challenge', label: 'Goal or Brainstorm Topic', type: 'textarea', placeholder: 'e.g., Original interactive lead magnets for a B2B accounting SaaS', required: true },
      { name: 'constraints', label: 'Constraints or Audience', type: 'text', placeholder: 'e.g., Small business owners, zero paid ad spend', required: false },
    ],
    systemInstruction:
      'Generate 8 actionable, non-generic creative concepts. For each idea, provide: Concept Name, Execution Format, and Why It Works.',
  },
  {
    id: 'bio-generator',
    name: 'Bio Generator',
    description: 'Write crisp personal and executive bios for LinkedIn, X, speaker intros, and portfolios.',
    category: 'Creative Tools',
    iconName: 'UserCheck',
    defaultCreditCost: 1,
    featured: false,
    fields: [
      { name: 'nameRole', label: 'Name & Current Role', type: 'text', placeholder: 'e.g., Elena Rostova, Head of Content at MetricFlow', required: true },
      { name: 'highlights', label: 'Key Achievements & Focus', type: 'textarea', placeholder: 'Scaled organic traffic to 400k/mo, previously TechCrunch contributor, speaks on SEO...', required: true },
    ],
    systemInstruction:
      'Generate 4 tailored bios: 1) X/Social Micro-Bio (under 160 chars), 2) LinkedIn About Summary, 3) Third-Person Speaker Bio, and 4) Casual Newsletter Author Note.',
  },
];

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'For individuals exploring AI-assisted writing',
    monthlyPrice: 0,
    annualPrice: 0,
    monthlyCredits: 50,
    features: [
      '50 monthly AI credits included',
      'Access to 20+ core writing & social tools',
      'Standard Gemini response speed',
      'Save up to 15 documents',
    ],
    isPopular: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For creators, marketers, and growing brands',
    monthlyPrice: 29,
    annualPrice: 276,
    monthlyCredits: 600,
    features: [
      '600 monthly AI credits included',
      'Full access to all 42 AI content tools + AI Chat',
      'Unlimited saved documents & TXT exports',
      'Priority Gemini processing & full generation history',
    ],
    isPopular: true,
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'For agencies and high-volume content teams',
    monthlyPrice: 79,
    annualPrice: 756,
    monthlyCredits: 2500,
    features: [
      '2,500 monthly AI credits included',
      'All 42 advanced AI tools + SEO & E-commerce suites',
      'Team workspace collaboration & shared templates',
      'Dedicated priority support & custom credit top-ups',
    ],
    isPopular: false,
  },
];

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  id: 'main',
  heroHeadline: 'Create Amazing Content with the Power of AI',
  heroSubheadline:
    'WriteGenius AI helps marketing teams, founders, and creators draft SEO blog posts, ad copy, product listings, and social campaigns in seconds—all in one unified workspace.',
  ctaPrimaryText: 'Start Creating Free',
  ctaSecondaryText: 'Explore AI Tools',
  supportEmail: 'support@writegenius.ai',
  companyLocation: 'San Francisco, CA',
};

export function getToolById(toolId: string): AIToolDefinition | undefined {
  return AI_TOOLS.find((t) => t.id === toolId);
}
