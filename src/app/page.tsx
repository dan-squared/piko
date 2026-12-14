import { HugeiconsIcon } from '@hugeicons/react';
import { Call02Icon } from '@hugeicons/core-free-icons';
import { PikoIcon } from '@/components/PikoMark';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { LandingFaq, type FaqItem } from '@/components/landing/LandingFaq';
import { PricingCalculator } from '@/components/landing/PricingCalculator';
import {
  PIKO_BLOCK_PRICE_ETB,
  PIKO_ORDER_PHONE_DISPLAY,
  PIKO_ORDER_PHONE_HREF,
  PIKO_SETUP_FEE_ETB,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from '@/lib/landing-config';

const ETB = new Intl.NumberFormat('en-US');

const FAQS: FaqItem[] = [
  {
    question: 'Do guests need to download an app?',
    answer:
      'Never. Guests tap the top of any iPhone or Android phone on the table block, or point their camera at the QR code, and your venue page opens immediately in their browser.',
  },
  {
    question: 'What does the setup fee cover?',
    answer:
      'Complete onboarding for your café: your custom venue page, full menu digitization, table-by-table NFC & QR programming, and 48-hour delivery anywhere in Addis Ababa.',
  },
  {
    question: 'How fast can I update menu prices?',
    answer:
      'About ten seconds from your phone. Open your Piko menu manager, change a price or toggle an item sold out, and every table reflects the update immediately with zero reprinting.',
  },
  {
    question: 'How do Telebirr, CBE, and BOA payments work?',
    answer:
      'Your verified Ethiopian bank and mobile money accounts live in the Pay Bill sheet. Guests tap once to copy the exact account number, so waiters never have to read 13-digit numbers across a busy room.',
  },
  {
    question: 'Does it work on older phones without NFC?',
    answer:
      'Yes. Every waterproof Piko block pairs an embedded NFC chip with a crisp, matte-printed QR code so every phone works reliably.',
  },
  {
    question: 'Can I add more table blocks later?',
    answer:
      'Yes. Anytime you add tables or open a patio section, order extra pre-programmed NFC & QR blocks for 850 ETB each with no second setup fee.',
  },
];

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        telephone: PIKO_ORDER_PHONE_DISPLAY,
        areaServed: {
          '@type': 'City',
          name: 'Addis Ababa',
          addressCountry: 'ET',
        },
      },
      {
        '@type': 'Product',
        name: 'Piko Waterproof NFC & QR Table Block',
        description: SITE_DESCRIPTION,
        brand: { '@type': 'Brand', name: SITE_NAME },
        offers: [
          {
            '@type': 'Offer',
            name: 'One-time café setup',
            price: PIKO_SETUP_FEE_ETB,
            priceCurrency: 'ETB',
            availability: 'https://schema.org/InStock',
          },
          {
            '@type': 'Offer',
            name: 'Per waterproof NFC & QR block',
            price: PIKO_BLOCK_PRICE_ETB,
            priceCurrency: 'ETB',
            availability: 'https://schema.org/InStock',
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-[100svh] bg-white text-[#404040] antialiased selection:bg-[#FF0800]/12 selection:text-[#FF0800]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Scroll-Tucked Floating Header */}
      <LandingHeader />

      <main>
        {/* Ultra-Simple Hero */}
        <section className="flex min-h-[calc(100svh-72px)] flex-col justify-center bg-white px-5 pt-8 pb-14 sm:pt-10 sm:pb-16">
          <div className="mx-auto flex w-full max-w-[840px] flex-col items-center gap-10 sm:gap-12 text-center">
            <div className="flex flex-col items-center">
              <h1 className="mx-auto max-w-[540px] text-[34px] sm:text-[48px] font-medium leading-[1.06] tracking-[-0.036em] text-[#111111] text-balance">
                One tap at the table.
              </h1>

              <p className="mt-3.5 text-[15.5px] sm:text-[17px] font-normal leading-[1.5] tracking-[-0.012em] text-[#6E6E73]">
                Menu, Wi-Fi, and pay bill in one place.
              </p>

              <div className="mt-7 flex justify-center">
                <a
                  href={PIKO_ORDER_PHONE_HREF}
                  className="piko-press piko-pill-solid inline-flex h-11 items-center justify-center gap-2 rounded-full pl-5 pr-6 text-[14.5px] font-medium tracking-[-0.015em]"
                >
                  <HugeiconsIcon
                    icon={Call02Icon}
                    size={15}
                    strokeWidth={2}
                    className="shrink-0"
                  />
                  <span>Order for your café</span>
                </a>
              </div>
            </div>

            <div
              role="img"
              aria-label="Piko waterproof NFC and QR table block"
              className="aspect-[16/10] w-full rounded-[24px] bg-[#F2F2F4]"
            />
          </div>
        </section>

        {/* Concise Editorial Statement */}
        <section className="bg-white px-5 py-12 sm:py-20">
          <div className="mx-auto w-full max-w-[600px]">
            <div className="space-y-5 text-[18px] sm:text-[21px] font-normal leading-[1.6] tracking-[-0.018em] text-[#404040]">
              <p>
                No more menus scratched out in pen, peeling QR stickers, or
                shouting Wi-Fi passwords and 13-digit bank numbers across a busy
                room.
              </p>
              <p>
                Piko is one durable block on the table paired with a fast page,
                so guests browse, connect, and pay in seconds while you see peak
                hours automatically.
              </p>
              <p className="font-medium text-[#111111]">
                One tap at the table. Everything your guest needs.
              </p>
            </div>
          </div>
        </section>

        {/* Clean Editorial Placeholder Grid */}
        <section className="bg-white px-5 pt-4 pb-16 sm:pb-24">
          <div className="mx-auto w-full max-w-[840px]">
            <div className="mb-5 grid grid-cols-1 gap-5 sm:mb-6 sm:grid-cols-2 sm:gap-6">
              <div
                role="img"
                aria-label="Piko table guest page preview placeholder"
                className="aspect-[39/61] w-full rounded-[24px] bg-[#F2F2F4]"
              />
              <div className="flex flex-col gap-5 sm:gap-6">
                <div
                  role="img"
                  aria-label="Piko NFC tap interaction placeholder"
                  className="aspect-[39/29] w-full rounded-[24px] bg-[#F2F2F4]"
                />
                <div
                  role="img"
                  aria-label="Piko counter stand detail placeholder"
                  className="aspect-[39/29] w-full rounded-[24px] bg-[#F2F2F4]"
                />
              </div>
            </div>

            <div
              role="img"
              aria-label="Piko block mounted on a café table in Addis Ababa"
              className="aspect-[16/10] w-full rounded-[24px] bg-[#F2F2F4]"
            />
          </div>
        </section>

        {/* Specs & Compact Standout Pricing + Table Customizer */}
        <section id="specs" className="bg-white px-5 scroll-mt-20">
          <div className="mx-auto w-full max-w-[600px]">
            <div className="grid grid-cols-1 gap-4 border-t border-[#EAEAEA] py-11 sm:grid-cols-12 sm:gap-8 sm:py-14">
              <div className="sm:col-span-4 text-[15px] font-medium leading-[1.6] tracking-[-0.015em] text-[#111111]">
                Table Block
              </div>
              <div className="sm:col-span-8 space-y-3 text-[15px] font-normal leading-[1.65] tracking-[-0.01em] text-[#525252]">
                <p>
                  Waterproof NFC + QR block
                  <br />
                  Works on every iPhone &amp; Android · No batteries
                </p>
                <p>
                  UV-matte surface, wipeable daily
                  <br />
                  Pre-programmed per table · 48h Addis delivery
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[#EAEAEA] py-11 sm:grid-cols-12 sm:gap-8 sm:py-14">
              <div className="sm:col-span-4 text-[15px] font-medium leading-[1.6] tracking-[-0.015em] text-[#111111]">
                Guest Page
              </div>
              <div className="sm:col-span-8 space-y-3 text-[15px] font-normal leading-[1.65] tracking-[-0.01em] text-[#525252]">
                <p>
                  Live menu with 10-second price &amp; sold-out edits
                  <br />
                  One-tap Telebirr, CBE &amp; BOA account copy
                </p>
                <p>
                  One-tap Wi-Fi · Private suggestion box
                  <br />
                  Google Review link · Passive EAT peak-hour insights
                </p>
              </div>
            </div>

            {/* Compact Standout Pricing + Interactive Customizer */}
            <div
              id="pricing"
              className="grid grid-cols-1 gap-5 border-t border-[#EAEAEA] py-11 sm:grid-cols-12 sm:gap-8 sm:py-14 scroll-mt-20"
            >
              <div className="sm:col-span-4 text-[15px] font-medium leading-[1.6] tracking-[-0.015em] text-[#111111]">
                Pricing
              </div>

              <div className="sm:col-span-8 space-y-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[15px] font-medium tracking-[-0.015em] text-[#111111]">
                        One-time café setup
                      </span>
                      <span className="tnum inline-flex items-center rounded-full border border-[#FF0800]/20 bg-[#FFF2F1] px-3 py-1 text-[13.5px] font-semibold leading-none tracking-[-0.02em] text-[#FF0800]">
                        {ETB.format(PIKO_SETUP_FEE_ETB)} ETB
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#525252]">
                      Custom venue page, menu digitization, table programming,
                      and 48h Addis delivery.
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[15px] font-medium tracking-[-0.015em] text-[#111111]">
                        Per NFC &amp; QR block
                      </span>
                      <span className="tnum inline-flex items-center rounded-full border border-[#FF0800]/20 bg-[#FFF2F1] px-3 py-1 text-[13.5px] font-semibold leading-none tracking-[-0.02em] text-[#FF0800]">
                        {ETB.format(PIKO_BLOCK_PRICE_ETB)} ETB
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#525252]">
                      Waterproof tap + scan hardware mapped to each table. Add
                      more anytime.
                    </p>
                  </div>
                </div>

                <PricingCalculator />

                <div>
                  <a
                    href={PIKO_ORDER_PHONE_HREF}
                    className="piko-press piko-pill-solid inline-flex h-11 items-center justify-center gap-2 rounded-full pl-5 pr-6 text-[14.5px] font-medium tracking-[-0.015em]"
                  >
                    <HugeiconsIcon
                      icon={Call02Icon}
                      size={15}
                      strokeWidth={2}
                      className="shrink-0"
                    />
                    <span>Order for your café</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Minimal Accordion FAQs */}
        <section
          id="faqs"
          className="bg-white px-5 pt-8 pb-16 sm:pt-12 sm:pb-20 scroll-mt-20"
        >
          <div className="mx-auto w-full max-w-[600px]">
            <h2 className="mb-6 text-[15px] font-medium leading-[1.5] tracking-[-0.015em] text-[#111111]">
              FAQs
            </h2>
            <LandingFaq items={FAQS} />
          </div>
        </section>
      </main>

      {/* Quiet Centered Minimal Footer */}
      <footer className="bg-white px-5 pt-10 pb-14">
        <div className="mx-auto flex w-full max-w-[600px] flex-col items-center text-center gap-4">
          <PikoIcon height={16} />
          <p className="text-[12.5px] font-normal tracking-[-0.01em] text-[#6E6E73]">
            © 2026 Piko · Addis Ababa
          </p>
        </div>
      </footer>
    </div>
  );
}
