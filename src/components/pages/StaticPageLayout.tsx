import { pageParagraphs } from '@/lib/pages'

// Shared layout for simple content pages (about, contact, shipping, privacy, size-guide).
// Title and body come from the Page model (DB), bilingual EN/ES with fallback handled by getPage().
export function StaticPageLayout({
  eyebrow, title, content,
}: {
  eyebrow: string
  title: string
  content: string
}) {
  const paragraphs = pageParagraphs(content)

  return (
    <div className="bg-white">
      <section className="py-20 md:py-28 px-6 md:px-10 lg:px-16 max-w-3xl mx-auto">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-5 text-center">{eyebrow}</p>
        <h1 className="font-display text-4xl md:text-5xl font-light text-dior-black mb-12 text-center leading-tight">
          {title}
        </h1>
        <div className="space-y-6">
          {paragraphs.map((p, i) => (
            <p key={i} className="font-body text-sm text-dior-gray-600 leading-relaxed whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
      </section>
    </div>
  )
}
