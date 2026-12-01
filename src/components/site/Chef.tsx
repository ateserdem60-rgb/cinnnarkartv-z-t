import Image from "next/image";
import Link from "next/link";
import { CHEF_HASH, telHref, type SiteContent } from "@/lib/content";
import { themeVars } from "./theme";
import { ChefCloseButton, HeroSlideshow, Reveal } from "./client";
import { InstagramIcon, LeafIcon, MenuIcon, PhoneIcon, RouteIcon } from "./icons";

type ChefItem = SiteContent["chef"]["items"][number];

/* Küçük altın süsleme: çizgi – yaprak – çizgi */
function Ornament({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex items-center gap-3 text-[#c9a45c] ${className}`}>
      <span className="h-px w-10 bg-gradient-to-r from-transparent to-current" />
      <LeafIcon width={16} height={16} />
      <span className="h-px w-10 bg-gradient-to-l from-transparent to-current" />
    </div>
  );
}

/* ───────────────── Ana sayfa bölümü ───────────────── */
export function ChefStrip({ title, intro, items }: { title: string; intro: string; items: ChefItem[] }) {
  const cover = items[0];
  return (
    <section id="sef-bolumu" aria-labelledby="sef-serit-baslik" className="chef-surface mb-12 overflow-hidden rounded-[30px]">
      {/* Bölüm kapağı: dokununca yandan kayan ekran açılır */}
      <a href={CHEF_HASH} className="group relative block h-[300px] overflow-hidden sm:h-[340px]" aria-label={`${title} ekranını aç`}>
        {cover && (
          <Image
            src={cover.image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            quality={75}
            className="object-cover transition duration-[1.2s] group-hover:scale-105"
            style={{ objectPosition: `50% ${cover.focusY}%` }}
          />
        )}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0e1c15] via-[#0e1c15]/55 to-[#0e1c15]/10" />
        <span className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <span className="chef-eyebrow block">Çınar mutfağından</span>
          <span id="sef-serit-baslik" className="heading mt-1 block text-[2.6rem] leading-[0.95] font-semibold text-[#f7f1e3] sm:text-5xl">
            {title}
          </span>
          {intro && <span className="mt-2 block max-w-md text-[1.02rem] text-[#e9e2cf]/85">{intro}</span>}
          <span className="btn btn-chef-solid mt-4 inline-flex">
            Keşfet <span aria-hidden>→</span>
          </span>
        </span>
      </a>
      <ul className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-4 pb-5 sm:px-6">
        {items.map((it, i) => (
          <li key={it.id} className="w-[44%] shrink-0 snap-start sm:w-[28%]">
            <a href={`${CHEF_HASH}/${it.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[18px] ring-1 ring-[#c9a45c]/35">
              <Image
                src={it.image}
                alt={it.name}
                fill
                sizes="(max-width: 640px) 44vw, 220px"
                quality={75}
                loading={i < 2 ? "eager" : "lazy"}
                className="object-cover transition duration-700 group-hover:scale-105"
                style={{ objectPosition: `50% ${it.focusY}%` }}
              />
              <span className="absolute inset-0 bg-gradient-to-t from-[#07110c]/90 via-[#07110c]/15 to-transparent" />
              <span className="absolute left-3 top-3 font-serif text-sm tracking-[0.2em] text-[#e7c77f]">{String(i + 1).padStart(2, "0")}</span>
              <span className="heading absolute inset-x-3 bottom-3 text-[1.2rem] leading-tight font-semibold text-[#f4eedf]">{it.name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────────────── Şefin Tavsiyeleri sayfası ───────────────── */
export function ChefPage({ content, embedded = false }: { content: SiteContent; embedded?: boolean }) {
  const { chef, general, contact } = content;
  const items = chef.items.filter((i) => !i.hidden);
  const tel = telHref(contact.phone);
  // Bu sayfada slayt yemeklerle başlar: mekân girişi karesi atlanır.
  const foodSlides = general.heroSlides.filter((s) => !s.url.startsWith("/mekan/"));
  const slides =
    foodSlides.length > 0 ? foodSlides : items.map((i) => ({ id: i.id, url: i.image, caption: i.name, alt: i.name, focusY: i.focusY }));

  return (
    <div className="chef-page" style={themeVars(content)}>
      {!embedded && <a href="#oneriler" className="skip-link">İçeriğe geç</a>}

      {/* Üst çubuk */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-3 pt-3 sm:px-6 sm:pt-5">
        {embedded ? (
          <ChefCloseButton className="chef-pill" />
        ) : (
          <Link href="/" className="chef-pill">
            <span aria-hidden>←</span> Ana sayfa
          </Link>
        )}
        <Link href="/menu" className="chef-pill">
          <MenuIcon width={18} height={18} /> Menü
        </Link>
      </div>

      {/* Kapak: yemek slaytı */}
      <header className="relative">
        <div className="relative h-[68svh] min-h-[420px] max-h-[760px] w-full overflow-hidden">
          {slides.length > 0 && <HeroSlideshow slides={slides} seconds={general.slideSeconds} insetTop />}
          <div aria-hidden className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-b from-black/45 via-transparent to-[#0c1712]" />
        </div>
        <div className="relative z-10 mx-auto -mt-36 max-w-3xl px-5 text-center sm:-mt-44">
          <p className="chef-eyebrow">{general.brandName}</p>
          <h1 className="heading mt-2 text-[3rem] leading-[0.95] font-semibold text-[#f7f1e3] sm:text-7xl">{chef.title}</h1>
          <Ornament className="mt-5 justify-center" />
          {chef.intro && <p className="mx-auto mt-4 max-w-md text-[1.1rem] leading-relaxed text-[#e9e2cf]/85">{chef.intro}</p>}
        </div>
      </header>

      {/* Öneriler */}
      <div id={embedded ? undefined : "oneriler"} className="mx-auto max-w-5xl px-5 pt-14 pb-16 sm:px-8">
        <ol className="space-y-16 sm:space-y-24">
          {items.map((it, i) => (
            <li key={it.id} id={`sef-${it.id}`} className="scroll-mt-6">
              <Reveal>
                <article className={`grid items-center gap-6 sm:grid-cols-2 sm:gap-12 ${i % 2 ? "sm:[&>*:first-child]:order-2" : ""}`}>
                  <div className="relative mx-auto w-full max-w-[420px]">
                    <div aria-hidden className="absolute -inset-2 rounded-[30px] border border-[#c9a45c]/30" />
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] shadow-[0_30px_60px_-25px_rgba(0,0,0,0.8)]">
                      <Image
                        src={it.image}
                        alt={`${it.name}${it.description ? `: ${it.description}` : ""}`}
                        fill
                        sizes="(max-width: 640px) 92vw, 420px"
                        quality={75}
                        loading={i === 0 ? "eager" : "lazy"}
                        className="object-cover"
                        style={{ objectPosition: `50% ${it.focusY}%` }}
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                    </div>
                    {it.tag && <span className="chef-tag absolute left-4 top-4">{it.tag}</span>}
                  </div>
                  <div className="text-center sm:text-left">
                    <p className="chef-number">{String(i + 1).padStart(2, "0")}</p>
                    <h2 className="heading mt-1 text-[2.4rem] leading-[1.05] font-semibold text-[#f7f1e3] sm:text-5xl">{it.name}</h2>
                    <div aria-hidden className="mx-auto mt-4 h-px w-14 bg-[#c9a45c] sm:mx-0" />
                    {it.description && <p className="mt-4 text-[1.15rem] leading-relaxed text-[#e9e2cf]/85">{it.description}</p>}
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>

        {/* Kapanış */}
        <Reveal className="mt-20">
          <section aria-label="Sipariş ve iletişim" className="chef-surface rounded-[28px] px-5 py-8 text-center sm:px-10">
            <Ornament className="justify-center" />
            <p className="heading mt-4 text-[2rem] leading-tight font-semibold text-[#f7f1e3]">Afiyet olsun</p>
            <p className="mx-auto mt-2 max-w-sm text-[#e9e2cf]/80">Menünün tamamına göz atın veya masanızı ayırtmak için bizi arayın.</p>
            <div className="mx-auto mt-6 grid max-w-xl gap-2.5 sm:grid-cols-3">
              <Link href="/menu" className="btn btn-chef-solid">
                <MenuIcon /> Menüyü Gör
              </Link>
              {tel && (
                <a href={tel} className="btn btn-chef">
                  <PhoneIcon /> Şimdi Ara
                </a>
              )}
              {contact.googleMapsUrl && (
                <a href={contact.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-chef">
                  <RouteIcon /> Yol Tarifi
                </a>
              )}
            </div>
            {contact.instagramUrl && (
              <a
                href={contact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="chef-link mx-auto mt-5 justify-center"
              >
                <InstagramIcon width={20} height={20} /> @{contact.instagramUrl.replace(/\/$/, "").split("/").pop()} — Instagram’da takip edin
              </a>
            )}
          </section>
        </Reveal>

        <p className="mt-10 text-center text-sm text-[#e9e2cf]/50">
          © {new Date().getFullYear()} {general.brandName}
        </p>
      </div>
    </div>
  );
}
