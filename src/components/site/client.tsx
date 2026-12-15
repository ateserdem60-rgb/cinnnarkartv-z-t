"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Ana sayfa kapağında tanıtım filmi.
 * - Önce kapak karesi (poster) öncelikli yüklenir; video sayfa yüklendikten sonra eklenir.
 * - Önce SESLİ oynatmayı dener. Tarayıcı izin vermezse (telefonlarda genellikle dokunmadan sese izin yoktur)
 *   sessiz devam eder; ses düğmesi parlar, videonun boş alanına dokunmak da sesi açar.
 * - Veri tasarrufu açıksa veya "hareketi azalt" tercih edilmişse yalnızca kapak karesi gösterilir; ziyaretçi isterse oynatır.
 * - Telefonda video kapağı doldurur; geniş ekranda dikey video ortalanır, arkasında bulanık kapak karesi durur.
 */
export function HeroVideo({ src, poster, title }: { src: string; poster: string; title: string }) {
  const [mounted, setMounted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [hint, setHint] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  // Video eklendiğinde: önce sesli, olmazsa sessiz başlat
  useEffect(() => {
    if (!mounted) return;
    const v = ref.current;
    if (!v) return;
    let hintTimer = 0;
    v.muted = false;
    v.play()
      .then(() => setMuted(false))
      .catch(() => {
        v.muted = true;
        setMuted(true);
        setHint(true);
        hintTimer = window.setTimeout(() => setHint(false), 6000);
        v.play().catch(() => setPlaying(false));
      });
    return () => window.clearTimeout(hintTimer);
  }, [mounted]);

  const setSound = (on: boolean) => {
    const v = ref.current;
    if (!v) return;
    v.muted = !on;
    if (on && v.paused) void v.play();
    setMuted(!on);
    setHint(false);
  };

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (conn?.saveData || reduce) {
      const id = requestAnimationFrame(() => setBlocked(true));
      return () => cancelAnimationFrame(id);
    }
    const start = () => setMounted(true);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!mounted) {
      setBlocked(false);
      setMounted(true);
      return;
    }
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0c1611]" role="region" aria-label={`Tanıtım filmi: ${title}`}>
      {/* Geniş ekran zemini: bulanık kapak karesi */}
      {poster && (
        <div aria-hidden className="absolute inset-0 hidden scale-110 bg-cover bg-center opacity-70 blur-2xl sm:block" style={{ backgroundImage: `url("${poster}")` }} />
      )}
      {poster && (
        <Image
          src={poster}
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="(max-width: 640px) 100vw, 400px"
          quality={75}
          className={`object-cover sm:object-contain transition-opacity duration-700 ${playing ? "opacity-0" : "opacity-100"}`}
        />
      )}
      {mounted && (
        <video
          ref={ref}
          className={`absolute inset-0 h-full w-full object-cover sm:object-contain transition-opacity duration-700 ${playing ? "opacity-100" : "opacity-0"}`}
          src={src}
          poster={poster || undefined}
          muted
          loop
          playsInline
          preload="auto"
          aria-label={title}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
      )}

      {/* Videonun boş alanına dokunmak sesi açar */}
      {mounted && muted && (
        <button type="button" className="absolute inset-0 z-[5] cursor-pointer" aria-label="Tanıtım filminin sesini aç" onClick={() => setSound(true)} />
      )}

      {/* Premium ses düğmesi */}
      {mounted && (
        <div className="absolute bottom-6 left-4 z-10 flex items-center gap-2.5 sm:bottom-7 sm:left-6">
          <button
            type="button"
            onClick={() => setSound(muted)}
            className="sound-btn"
            data-on={!muted}
            aria-pressed={!muted}
            aria-label={muted ? "Sesi aç" : "Sesi kapat"}
          >
            {muted ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" fillOpacity=".15" />
                <path d="m22 9-6 6M16 9l6 6" />
              </svg>
            ) : (
              <span className="sound-eq" aria-hidden>
                <i />
                <i />
                <i />
                <i />
              </span>
            )}
          </button>
          <span className={`sound-hint ${muted && hint ? "sound-hint-in" : ""}`} aria-hidden={!(muted && hint)}>
            Sesi açmak için dokunun
          </span>
        </div>
      )}

      <div className="absolute right-3 top-3 z-10 flex gap-2 sm:right-5 sm:top-5">
        {mounted && (
          <button
            type="button"
            onClick={() => {
              const v = ref.current;
              if (!v) return;
              v.currentTime = 0;
              void v.play();
            }}
            className="flex h-11 items-center gap-1.5 rounded-full bg-black/55 px-3.5 text-sm font-semibold text-white backdrop-blur-sm"
            aria-label="Tanıtım filmini baştan oynat"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
            </svg>
            <span className="hidden min-[380px]:inline">Baştan</span>
          </button>
        )}
        <button
          type="button"
          onClick={toggle}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm"
          aria-label={!mounted || !playing ? "Tanıtım filmini oynat" : "Tanıtım filmini duraklat"}
        >
          {!mounted || !playing ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
          )}
        </button>
      </div>
      {blocked && !mounted && (
        <button type="button" onClick={toggle} className="absolute left-1/2 top-1/3 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/60 px-5 py-3 font-semibold text-white backdrop-blur-sm">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
          Tanıtım filmini izle
        </button>
      )}
    </div>
  );
}

/**
 * Şefin Tavsiyeleri ekranı: sağdan yavaşça kayarak açılan tam ekran katman.
 * - "#sefin-tavsiyeleri" bağlantısıyla açılır; telefonun geri tuşu veya "Geri" düğmesi kapatır.
 * - Açıkken arka sayfa kaydırılmaz; Esc ile kapanır; odak ekrana taşınır ve kapanınca geri döner.
 * - İçerik yalnızca açıldığında yüklenir (görseller ve slayt boşuna veri harcamaz).
 */
export function ChefOverlay({ children, label }: { children: React.ReactNode; label: string }) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let openTimer = 0;
    let closeTimer = 0;
    const sync = () => {
      const want = location.hash.startsWith(CHEF_HASH);
      window.clearTimeout(openTimer);
      window.clearTimeout(closeTimer);
      if (want) {
        lastFocus.current = document.activeElement as HTMLElement | null;
        setMounted(true);
        // Önce ekran dışında çizilsin, sonra kaysın
        openTimer = window.setTimeout(() => setOpen(true), 30);
      } else {
        setOpen(false);
        // Kayma bittikten sonra içerik kaldırılır (animasyon çalışmasa da)
        closeTimer = window.setTimeout(() => setMounted(false), 800);
      }
    };
    const close = () => {
      if (location.hash.startsWith(CHEF_HASH)) history.back();
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("chef:close", close);
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(closeTimer);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("chef:close", close);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;
    if (open) {
      const prev = html.style.overflow;
      html.style.overflow = "hidden";
      panelRef.current?.focus({ preventScroll: true });
      // "#sefin-tavsiyeleri/yemek-id" ile açıldıysa o yemeğe kaydır
      const dish = location.hash.split("/")[1];
      const t = dish
        ? window.setTimeout(() => {
            const el = document.getElementById(`sef-${dish}`);
            const panel = panelRef.current;
            if (el && panel) panel.scrollTop += el.getBoundingClientRect().top - 16;
          }, 780)
        : 0;
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && window.dispatchEvent(new Event("chef:close"));
      window.addEventListener("keydown", onKey);
      return () => {
        html.style.overflow = prev;
        window.clearTimeout(t);
        window.removeEventListener("keydown", onKey);
      };
    }
    lastFocus.current?.focus?.({ preventScroll: true });
  }, [open, mounted]);

  if (!mounted) return null;
  return (
    <div className="fixed inset-0 z-[70]" aria-hidden={!open} style={{ pointerEvents: open ? "auto" : "none" }}>
      <div
        className="chef-overlay-backdrop absolute inset-0 bg-black/55"
        style={{ opacity: open ? 1 : 0 }}
        onClick={() => window.dispatchEvent(new Event("chef:close"))}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="chef-overlay-panel absolute inset-0 overflow-y-auto overscroll-contain outline-none"
        style={{ transform: open ? "translateX(0)" : "translateX(100%)" }}
      >
        {children}
      </div>
    </div>
  );
}

/** Çocuklarını sayfa ilk ekranın ötesine kaydırılınca gösterir (enabled=false ise hep görünür). */
export function ShowAfterScroll({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [show, setShow] = useState(!enabled);
  useEffect(() => {
    if (!enabled) return;
    const on = () => setShow(window.scrollY > window.innerHeight * 0.55);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [enabled]);
  return (
    <div
      className="transition-all duration-500"
      style={{ opacity: show ? 1 : 0, transform: show ? "none" : "translateY(24px)", pointerEvents: show ? "auto" : "none" }}
      aria-hidden={!show}
    >
      {children}
    </div>
  );
}

/** Şefin Tavsiyeleri ekranındaki "Geri" düğmesi. */
export function ChefCloseButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event("chef:close"))}>
      <span aria-hidden>←</span> Geri
    </button>
  );
}

/** Kaydırınca yumuşakça beliren içerik (hareketi azalt tercihine uyar). */
export function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${shown ? "reveal-in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/**
 * Kapak slaytı: yemek görselleri yumuşak geçiş ve yavaş yakınlaşmayla (tanıtım filmi etkisi) sırayla geçer.
 * - Yalnızca ilk görsel öncelikli yüklenir; diğerleri tembel yüklenir.
 * - Duraklat/oynat düğmesi vardır (WCAG 2.2.2); "hareketi azalt" tercihinde yakınlaşma kapanır ve slayt otomatik ilerlemez.
 * - Sekme arka plandayken ilerlemez.
 */
export function HeroSlideshow({
  slides,
  seconds,
  insetTop = false,
}: {
  slides: { id: string; url: string; caption: string; alt: string; focusY?: number }[];
  seconds: number;
  /** Üstte sabit bir çubuk varsa yazı ve düğmeleri aşağı kaydırır. */
  insetTop?: boolean;
}) {
  const topCls = insetTop ? "top-[4.25rem] sm:top-20" : "top-3 sm:top-5";
  // i: görünen kare, prev: kararan kare (yakınlaşması sıfırlanıp zıplamasın), mounted: DOM'a eklenen kare sayısı
  // (görseller sırası geldikçe yüklenir; her zaman bir sonraki kare önceden hazırdır).
  const [pos, setPos] = useState({ i: 0, prev: -1, mounted: Math.min(2, slides.length) });
  const index = pos.i;
  const advance = () =>
    setPos((p) => ({ i: (p.i + 1) % slides.length, prev: p.i, mounted: Math.min(slides.length, Math.max(p.mounted, p.i + 3)) }));
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const fadeMs = seconds <= 3 ? 700 : 1400;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const running = !paused && !reduced && slides.length > 1;
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") advance();
    }, seconds * 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, seconds, slides.length]);

  const current = slides[index] ?? slides[0];
  return (
    <div className="absolute inset-0" role="region" aria-roledescription="slayt gösterisi" aria-label="Lezzetlerimiz">
      {slides.map((s, i) =>
        i < pos.mounted ? (
          <div
            key={s.id}
            aria-hidden={i !== index}
            className="absolute inset-0 ease-in-out"
            style={{ opacity: i === index ? 1 : 0, transition: `opacity ${fadeMs}ms ease-in-out`, zIndex: i === index ? 2 : i === pos.prev ? 1 : 0 }}
          >
            <Image
              src={s.url}
              alt={s.alt || s.caption}
              fill
              priority={i === 0}
              fetchPriority={i === 0 ? "high" : "low"}
              sizes="(max-width: 1152px) 100vw, 1152px"
              quality={75}
              className={`object-cover ${(i === index || i === pos.prev) && !reduced ? "kenburns" : ""}`}
              style={{
                objectPosition: `50% ${s.focusY ?? 50}%`,
                animationDuration: `${seconds + 1.5}s`,
                transformOrigin: i % 2 ? "35% 45%" : "65% 55%",
              }}
            />
          </div>
        ) : null,
      )}

      {current?.caption && (
        <p key={current.id} className={`slide-caption absolute left-4 z-10 max-w-[70%] rounded-full bg-black/55 px-4 py-1.5 text-sm font-semibold tracking-wide text-white backdrop-blur-sm sm:left-6 sm:text-base ${topCls}`} aria-live={running ? "off" : "polite"}>
          {current.caption}
        </p>
      )}

      {slides.length > 1 && (
        <div className={`absolute right-3 z-10 flex items-center gap-2 sm:right-5 ${topCls}`}>
          <div className="hidden items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-2 sm:flex" aria-hidden>
            {slides.map((s, i) => (
              <span key={s.id} className={`h-1.5 rounded-full bg-white transition-all ${i === index ? "w-5 opacity-100" : "w-1.5 opacity-50"}`} />
            ))}
          </div>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm"
              aria-label={paused ? "Slaytı oynat" : "Slaytı duraklat"}
            >
              {paused ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
              )}
            </button>
          )}
          {reduced && (
            <button
              type="button"
              onClick={advance}
              className="flex h-11 items-center justify-center rounded-full bg-black/55 px-4 text-sm font-semibold text-white"
            >
              Sonraki
            </button>
          )}
        </div>
      )}
    </div>
  );
}
import { ChefIcon, CopyIcon, MenuIcon, PhoneIcon, PlayIcon, RouteIcon } from "./icons";
import { CHEF_HASH } from "@/lib/content";

/**
 * Görselin altındaki üç ana işlem. "Yol Tarifi Al", görseli kapatan bir pencere yerine
 * düğmelerin hemen altında Google Maps / Apple Haritalar seçeneklerini açar.
 */
export function HeroActions({ google, apple, tel, chefHref, chefLabel }: { google: string; apple: string; tel: string; chefHref?: string; chefLabel?: string }) {
  const [open, setOpen] = useState(false);
  const hasRoute = !!(google || apple);
  const both = !!(google && apple);
  const half = hasRoute && tel; // ikisi de varsa yan yana
  const cls = `btn btn-ghost ${half ? "" : "col-span-2 sm:col-span-1"}`;
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <a href="#menu" className="btn btn-primary col-span-2 sm:col-span-1">
          <MenuIcon /> Menüyü Gör
        </a>
        {chefHref && (
          <a href={chefHref} className="btn btn-chef col-span-2 sm:order-last sm:col-span-3">
            <ChefIcon /> {chefLabel || "Şefin Tavsiyeleri"}
            <span aria-hidden className="ml-1 opacity-80">→</span>
          </a>
        )}
        {hasRoute &&
          (both ? (
            <button type="button" className={cls} aria-expanded={open} aria-controls="yol-secenekleri" onClick={() => setOpen((v) => !v)}>
              <RouteIcon /> Yol Tarifi Al
            </button>
          ) : (
            <a className={cls} href={google || apple} target="_blank" rel="noopener noreferrer">
              <RouteIcon /> Yol Tarifi Al
            </a>
          ))}
        {tel && (
          <a href={tel} className={cls}>
            <PhoneIcon /> Şimdi Ara
          </a>
        )}
      </div>
      {both && (
        <div id="yol-secenekleri" hidden={!open} className="mt-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <a className="btn btn-ghost" href={google} target="_blank" rel="noopener noreferrer">Google Maps</a>
            <a className="btn btn-ghost" href={apple} target="_blank" rel="noopener noreferrer">Apple Haritalar</a>
          </div>
        </div>
      )}
    </>
  );
}

export function CopyButton({ text, label = "Adresi Kopyala" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");
  async function copy() {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setState("ok");
    } catch {
      setState("err");
    }
    setTimeout(() => setState("idle"), 2500);
  }
  return (
    <button type="button" onClick={copy} className="btn btn-ghost">
      <CopyIcon /> <span aria-live="polite">{state === "ok" ? "Kopyalandı" : state === "err" ? "Kopyalanamadı" : label}</span>
    </button>
  );
}

/** Video yalnızca ziyaretçi oynat'a bastığında yüklenir; sesli otomatik oynatma yoktur. */
export function VideoFacade({
  title,
  poster,
  kind,
  src,
}: {
  title: string;
  poster: string;
  kind: "upload" | "embed";
  src: string;
}) {
  const [play, setPlay] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black/80">
      {play ? (
        kind === "upload" ? (
          <video className="h-full w-full" src={src} controls autoPlay playsInline preload="metadata" poster={poster || undefined}>
            Tarayıcınız video oynatmayı desteklemiyor.
          </video>
        ) : (
          <iframe
            className="h-full w-full"
            src={src}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )
      ) : (
        <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0 h-full w-full text-left" aria-label={`Videoyu oynat: ${title}`}>
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#2b4a35] to-[#13241b]" />
          )}
          <span className="absolute inset-0 bg-black/25 transition group-hover:bg-black/15" />
          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1e3a2a] shadow-lg">
            <PlayIcon width={30} height={30} />
          </span>
        </button>
      )}
    </div>
  );
}
