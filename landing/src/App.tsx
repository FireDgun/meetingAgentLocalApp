import { useState } from "react";
import {
  Brain, Mic, FileText, ListChecks, BarChart3, Users, Zap,
  ChevronDown, ChevronUp, Check, Globe, Download, ArrowRight,
  Monitor, Shield, Star, Quote,
} from "lucide-react";
import { type Lang, getTranslations } from "./i18n";

const featureIcons = [Mic, Brain, FileText, ListChecks, Zap, Users];
const stepIcons = [Monitor, Brain, BarChart3, ArrowRight];

const testimonials = [
  {
    quote: "MeetingMind has completely transformed how our team handles meetings. We save at least 5 hours per week on note-taking and follow-ups.",
    name: "Sarah Chen",
    title: "VP of Engineering",
    company: "Cloudware Inc.",
  },
  {
    quote: "The AI-generated action items are incredibly accurate. It's like having a dedicated project manager in every meeting.",
    name: "David Rosenberg",
    title: "Product Manager",
    company: "Nexus Solutions",
  },
  {
    quote: "We rolled MeetingMind out to our entire sales team. The searchable transcripts alone have been a game-changer for deal reviews.",
    name: "Maria Lopez",
    title: "Director of Sales",
    company: "BrightPath Analytics",
  },
  {
    quote: "As a remote-first company, MeetingMind keeps everyone aligned. The summaries are concise, accurate, and delivered instantly.",
    name: "James Okonkwo",
    title: "CEO",
    company: "Distributed Labs",
  },
];

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const t = getTranslations(lang);
  const isRTL = lang === "he";

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen">
      {/* Navbar */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-surface-base/80 backdrop-blur-xl border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-7 h-7 text-accent" />
            <span className="text-lg font-bold">MeetingMind</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">{t.nav.features}</a>
            <a href="#pricing" className="hover:text-white transition-colors">{t.nav.pricing}</a>
            <a href="#faq" className="hover:text-white transition-colors">{t.nav.faq}</a>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLang(lang === "en" ? "he" : "en")}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-400 hover:text-white border border-surface-border rounded-lg hover:border-accent/30 transition-all"
            >
              <Globe className="w-4 h-4" />
              {lang === "en" ? "עברית" : "English"}
            </button>
            <a href="#" className="hidden sm:block text-sm text-gray-400 hover:text-white transition-colors">
              {t.nav.signIn}
            </a>
            <a href="#" className="bg-accent hover:bg-accent-light text-white text-sm font-medium px-5 py-2 rounded-full transition-all hover:shadow-lg hover:shadow-accent/25">
              {t.nav.download}
            </a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-accent/5 via-transparent to-transparent" />
        <div className="absolute top-20 start-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-accent/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-4xl mx-auto px-6 text-center relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-accent/10 border border-accent/20 rounded-full text-accent text-sm font-medium mb-8">
            <Zap className="w-4 h-4" />
            {t.hero.badge}
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6">
            {t.hero.title1}
            <br />
            <span className="gradient-text">{t.hero.title2}</span>
          </h1>

          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            {t.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="#" className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-light text-white font-semibold px-8 py-3.5 rounded-full text-lg transition-all hover:shadow-xl hover:shadow-accent/25 hover:-translate-y-0.5">
              <Download className="w-5 h-5" />
              {t.hero.cta}
            </a>
            <a href="#features" className="inline-flex items-center justify-center gap-2 bg-surface-card hover:bg-surface-hover text-white font-medium px-8 py-3.5 rounded-full text-lg border border-surface-border transition-all">
              {t.hero.ctaSecondary}
              <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">{t.features.title}</h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">{t.features.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {t.features.items.map((feat, i) => {
              const Icon = featureIcons[i];
              return (
                <div key={i} className="glass-card p-8 hover:border-accent/30 transition-all duration-300 group">
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-5 group-hover:bg-accent/20 transition-colors">
                    <Icon className="w-6 h-6 text-accent" />
                  </div>
                  <h3 className="text-lg font-semibold mb-3">{feat.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-surface-card/30">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">{t.howItWorks.title}</h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {t.howItWorks.steps.map((step, i) => {
              const Icon = stepIcons[i];
              return (
                <div key={i} className="text-center relative">
                  <div className="w-16 h-16 bg-accent/10 border-2 border-accent/30 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <Icon className="w-7 h-7 text-accent" />
                  </div>
                  <div className="text-accent font-bold text-sm mb-2">{step.num}</div>
                  <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                  <p className="text-gray-400 text-sm">{step.desc}</p>
                  {i < 3 && (
                    <div className="hidden md:block absolute top-8 start-[calc(100%-8px)] w-8 h-0.5 bg-accent/20" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">{t.pricing.title}</h2>
            <p className="text-gray-400 text-lg">{t.pricing.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.pricing.plans.map((plan, i) => (
              <div
                key={i}
                className={`glass-card p-8 relative ${
                  plan.popular ? "border-accent ring-1 ring-accent/20" : ""
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 start-1/2 -translate-x-1/2 bg-accent text-white text-xs font-bold px-4 py-1 rounded-full flex items-center gap-1">
                    <Star className="w-3 h-3" />
                    Popular
                  </div>
                )}
                <h3 className="text-lg font-semibold mb-2">{plan.name}</h3>
                <p className="text-gray-500 text-sm mb-4">{plan.desc}</p>
                <div className="mb-6">
                  {plan.price === "Custom" || plan.price === "מותאם" ? (
                    <span className="text-3xl font-bold">{plan.price}</span>
                  ) : (
                    <>
                      <span className="text-4xl font-bold">${plan.price}</span>
                      <span className="text-gray-500 text-sm">{t.pricing.monthly}</span>
                    </>
                  )}
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feat, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-gray-300">
                      <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                      {feat}
                    </li>
                  ))}
                </ul>
                <button
                  className={`w-full py-2.5 rounded-full text-sm font-medium transition-all ${
                    plan.popular
                      ? "bg-accent hover:bg-accent-light text-white hover:shadow-lg hover:shadow-accent/25"
                      : "bg-surface-elevated hover:bg-surface-hover text-white border border-surface-border"
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-surface-card/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              {lang === "en" ? "Loved by Teams Everywhere" : "נאהב על ידי צוותים בכל מקום"}
            </h2>
            <p className="text-gray-400 text-lg">
              {lang === "en"
                ? "See what professionals are saying about MeetingMind."
                : "ראה מה אנשי מקצוע אומרים על MeetingMind."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.map((t, i) => (
              <div key={i} className="glass-card p-8 relative">
                <Quote className="w-8 h-8 text-accent/20 absolute top-6 end-6" />
                <p className="text-gray-300 text-sm leading-relaxed mb-6">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent font-bold text-sm">
                    {t.name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div>
                    <div className="font-semibold text-sm">{t.name}</div>
                    <div className="text-gray-500 text-xs">{t.title}, {t.company}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">{t.faq.title}</h2>

          <div className="space-y-3">
            {t.faq.items.map((item, i) => (
              <div key={i} className="glass-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-start"
                >
                  <span className="font-medium text-sm">{item.q}</span>
                  {openFaq === i ? (
                    <ChevronUp className="w-5 h-5 text-accent shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-500 shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5">
                    <p className="text-gray-400 text-sm leading-relaxed">{item.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-accent/5 via-transparent to-transparent" />
        <div className="max-w-3xl mx-auto px-6 text-center relative">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            {lang === "en" ? "Ready to Transform Your Meetings?" : "מוכן לשנות את הפגישות שלך?"}
          </h2>
          <p className="text-gray-400 text-lg mb-8">
            {lang === "en"
              ? "Join thousands of professionals who never miss a detail."
              : "הצטרף לאלפי אנשי מקצוע שלא מפספסים אף פרט."}
          </p>
          <a href="#" className="inline-flex items-center gap-2 bg-accent hover:bg-accent-light text-white font-semibold px-8 py-3.5 rounded-full text-lg transition-all hover:shadow-xl hover:shadow-accent/25 hover:-translate-y-0.5">
            <Download className="w-5 h-5" />
            {t.hero.cta}
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-border py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-7 h-7 text-accent" />
                <span className="text-lg font-bold">MeetingMind</span>
              </div>
              <p className="text-gray-500 text-sm max-w-md">{t.footer.tagline}</p>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-4">{t.footer.product}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#features" className="hover:text-white transition-colors">{t.footer.features}</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">{t.footer.pricing}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t.footer.download}</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-4">{t.footer.company}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">{t.footer.about}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t.footer.privacy}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t.footer.terms}</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-surface-border mt-12 pt-8 text-center text-xs text-gray-600">
            © {new Date().getFullYear()} MeetingMind. {t.footer.rights}
          </div>
        </div>
      </footer>
    </div>
  );
}
