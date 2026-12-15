"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MENU_COVERS, type MenuCategory } from "@/lib/content";
import { MenuGlyph } from "./menuIcons";

/**
 * Menü kitabı
 * - İçindekiler: kategori kartları + menüde arama.
 * - Bir kategoriye dokununca kapak açılır, kitap o bölümde açılır (tam ekran).
 * - Bölümler arasında sayfa çevirme efekti: kaydırma (swipe), oklar, üst şerit veya klavye ←/→.
 * - Telefonun geri tuşu kitabı kapatır; "#menu/kategori" bağlantısı doğrudan o bölümü açar.
 * - "Hareketi azalt" tercihinde efektler kapanır.
 */

type Phase = "closed" | "opening" | "open" | "closing";
type Flip = { from: number; to: number; dir: 1 | -1; key: number };

const HASH = "#menu/";
const TURN_MS = 860;
const COVER_MS = 1050;

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
const norm = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .normalize("NFD").replace(/[̀-ͯ]/g, "");
const coverOf = (id: string) => MENU_COVERS[id] ?? { icon: "leaf" };

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

/* ───────────────────────── İçindekiler ───────────────────────── */

export function MenuBook({ cats, brand, picks = [] }: { cats: MenuCategory[]; brand: string; picks?: string[] }) {
  const pickSet = useMemo(() => new Set(picks), [picks]);
  const [phase, setPhase] = useState<Phase>("closed");
  const [cur, setCur] = useState(0);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [focusItem, setFocusItem] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const reduced = useReducedMotion();

  const phaseRef = useRef<Phase>("closed");
  const setP = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);
  const reducedRef = useRef(reduced);
  useLayoutEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);
  const lastFocus = useRef<HTMLElement | null>(null);
  // Animasyon sonu geçişleri; durum kontrolleri sayesinde bileşen yeniden bağlansa da güvenle çalışır.
  const later = (fn: () => void, ms: number) => window.setTimeout(fn, ms);

  const total = cats.reduce((n, c) => n + c.items.length, 0);

  const doOpen = useCallback(
    (i: number, itemId: string | null, push: boolean) => {
      if (phaseRef.current !== "closed" || !cats[i]) return;
      lastFocus.current = document.activeElement as HTMLElement | null;
      setCur(i);
      setFlip(null);
      setFocusItem(itemId);
      if (push) history.pushState({ menuBook: true }, "", HASH + cats[i].id);
      if (reducedRef.current) {
        setP("open");
      } else {
        setP("opening");
        later(() => phaseRef.current === "opening" && setP("open"), COVER_MS);
      }
    },
    [cats, setP],
  );

  const doClose = useCallback(() => {
    const p = phaseRef.current;
    if (p === "closed" || p === "closing") return;
    setFlip(null);
    if (reducedRef.current) {
      setP("closed");
    } else {
      setP("closing");
      later(() => phaseRef.current === "closing" && setP("closed"), COVER_MS + 300);
    }
    later(() => lastFocus.current?.focus?.({ preventScroll: true }), reducedRef.current ? 0 : COVER_MS + 320);
  }, [setP]);

  const close = useCallback(() => {
    if ((history.state as { menuBook?: boolean } | null)?.menuBook && location.hash.startsWith(HASH)) {
      history.back(); // popstate kapatır
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      doClose();
    }
  }, [doClose]);

  // Geri tuşu / doğrudan bağlantı
  useEffect(() => {
    const fromHash = () => {
      if (!location.hash.startsWith(HASH)) return -1;
      const id = decodeURIComponent(location.hash.slice(HASH.length));
      return cats.findIndex((c) => c.id === id);
    };
    const first = fromHash();
    if (first >= 0) doOpen(first, null, false);
    const onPop = () => {
      const i = fromHash();
      if (i < 0) doClose();
      else if (phaseRef.current === "closed") doOpen(i, null, false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [cats, doOpen, doClose]);

  // Arama
  const results = useMemo(() => {
    const q = norm(query.trim());
    if (q.length < 2) return null;
    const out: { ci: number; cat: string; id: string; name: string; desc: string; price: number | null; note: string }[] = [];
    cats.forEach((c, ci) =>
      c.items.forEach((it) => {
        if (norm(`${it.name} ${it.description} ${c.name}`).includes(q))
          out.push({ ci, cat: c.name, id: it.id, name: it.name, desc: it.description, price: it.price, note: it.note });
      }),
    );
    return out;
  }, [query, cats]);

  return (
    <div className="mb-index">
      <div className="mb-search">
        <MenuGlyph name="search" size={20} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Menüde ara: kebap, latte, pide…"
          aria-label="Menüde ara"
          enterKeyHint="search"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Aramayı temizle">
            <MenuGlyph name="close" size={18} />
          </button>
        )}
      </div>

      {results ? (
        <div className="mb-results" aria-live="polite">
          {results.length === 0 ? (
            <p className="mb-results-empty">“{query.trim()}” için sonuç bulunamadı.</p>
          ) : (
            <ul>
              {results.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => doOpen(r.ci, r.id, true)}>
                    <span className="min-w-0">
                      <span className="mb-r-name">
                        {r.name}
                        {pickSet.has(r.id) && <span className="mb-badge">Şefin Seçimi</span>}
                      </span>
                      <span className="mb-r-cat">{r.cat}{r.desc ? ` · ${r.desc}` : ""}</span>
                    </span>
                    {r.price !== null && (
                      <span className="mb-r-price">
                        {fmt(r.price)} <small>₺</small>
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <>
          <p className="mb-index-meta">
            {pad(cats.length)} bölüm <span aria-hidden>·</span> {total} ürün
          </p>
          <ul className="mb-grid">
            {cats.map((c, i) => {
              const cv = coverOf(c.id);
              const n = cats.length;
              const last = i === n - 1 && i > 0;
              // Telefon (2 sütun): ilk kart geniş, artan tek kart da geniş
              const wideM = i === 0 || (last && (n - 1) % 2 === 1);
              // Geniş ekran (3 sütun): ilk kart 2 sütun; son satırı tamamla
              const restD = (n - 2) % 3;
              const spanD = i === 0 ? 2 : last && n > 2 && restD === 1 ? 3 : last && n > 2 && restD === 2 ? 2 : 1;
              const wide = wideM;
              return (
                <li key={c.id} className={`${wideM ? "mb-wm" : ""} mb-d${spanD}`.trim()}>
                  <button type="button" className={`mb-tile ${cv.image ? "has-img" : "no-img"}`} onClick={() => doOpen(i, null, true)}>
                    {cv.image ? (
                      <Image
                        src={cv.image}
                        alt=""
                        fill
                        sizes={wide ? "(max-width: 768px) 100vw, 720px" : "(max-width: 768px) 50vw, 360px"}
                        quality={70}
                        loading={i < 3 ? "eager" : "lazy"}
                        className="object-cover"
                        style={{ objectPosition: `50% ${cv.focusY ?? 50}%` }}
                      />
                    ) : (
                      <span className="mb-tile-glyph">
                        <MenuGlyph name={cv.icon} size={wide ? 46 : 40} strokeWidth={1.1} />
                      </span>
                    )}
                    <span className="mb-tile-frame" aria-hidden />
                    <span className="mb-tile-num">{pad(i + 1)}</span>
                    <span className="mb-tile-text">
                      <span className="mb-tile-name heading">{c.name}</span>
                      <span className="mb-tile-count">{c.items.length} ürün</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {phase !== "closed" && (
        <BookOverlay
          cats={cats}
          brand={brand}
          phase={phase}
          cur={cur}
          setCur={setCur}
          flip={flip}
          setFlip={setFlip}
          focusItem={focusItem}
          clearFocusItem={() => setFocusItem(null)}
          reduced={reduced}
          picks={pickSet}
          onClose={close}
          later={later}
        />
      )}
    </div>
  );
}

/* ───────────────────────── Kitap ───────────────────────── */

function BookOverlay({
  cats,
  brand,
  phase,
  cur,
  setCur,
  flip,
  setFlip,
  focusItem,
  clearFocusItem,
  reduced,
  picks,
  onClose,
  later,
}: {
  cats: MenuCategory[];
  brand: string;
  phase: Phase;
  cur: number;
  setCur: (n: number) => void;
  flip: Flip | null;
  setFlip: (f: Flip | null) => void;
  focusItem: string | null;
  clearFocusItem: () => void;
  reduced: boolean;
  picks: Set<string>;
  onClose: () => void;
  later: (fn: () => void, ms: number) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const savedScroll = useRef(0);
  const flipKey = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const busy = flip !== null || phase !== "open";

  // Dokunmatik ekranda ilk açılışta bir kez kaydırma ipucu
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (phase !== "open") return;
    let seen = true;
    try {
      seen = sessionStorage.getItem("mb-hint") === "1";
      sessionStorage.setItem("mb-hint", "1");
    } catch {
      /* depolama kapalı */
    }
    if (seen || !window.matchMedia("(pointer: coarse)").matches) return;
    const a = window.setTimeout(() => setHint(true), 250);
    const b = window.setTimeout(() => setHint(false), 3600);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [phase]);

  const go = useCallback(
    (to: number) => {
      if (busy || to < 0 || to >= cats.length || to === cur) return;
      history.replaceState(history.state, "", HASH + cats[to].id);
      if (reduced) {
        setCur(to);
        baseRef.current?.scrollTo({ top: 0 });
        return;
      }
      savedScroll.current = baseRef.current?.scrollTop ?? 0;
      const f: Flip = { from: cur, to, dir: to > cur ? 1 : -1, key: ++flipKey.current };
      setFlip(f);
      later(() => {
        setCur(to);
        setFlip(null);
      }, TURN_MS + 40);
    },
    [busy, cats, cur, reduced, setCur, setFlip, later],
  );

  // İleri çevirmede alttaki sayfa yeni bölümün başından, çevrilen yaprak eski konumundan görünür
  useLayoutEffect(() => {
    if (!flip) return;
    if (flip.dir === 1) {
      if (baseRef.current) baseRef.current.scrollTop = 0;
      if (sheetRef.current) sheetRef.current.scrollTop = savedScroll.current;
    } else if (sheetRef.current) sheetRef.current.scrollTop = 0;
  }, [flip]);

  useLayoutEffect(() => {
    // geri çevirme bittiğinde yeni bölüm baştan başlasın
    if (!flip && baseRef.current) baseRef.current.scrollTop = 0;
  }, [cur, flip]);

  // Kaydırma kilidi, odak, klavye
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = prev;
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(cur + 1);
      else if (e.key === "ArrowLeft") go(cur - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cur, go, onClose]);

  // Etkin şeridi ortala
  useEffect(() => {
    const target = flip ? flip.to : cur;
    const el = chipsRef.current?.querySelector<HTMLElement>(`[data-i="${target}"]`);
    el?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", inline: "center", block: "nearest" });
  }, [cur, flip, reduced]);

  // Aramadan gelen ürüne git ve vurgula
  useEffect(() => {
    if (!focusItem || phase === "closing") return;
    const t = window.setTimeout(
      () => {
        const el = document.getElementById(`mb-item-${focusItem}`);
        const box = baseRef.current;
        if (el && box) {
          box.scrollTo({ top: Math.max(0, el.offsetTop - box.clientHeight / 3), behavior: reduced ? "auto" : "smooth" });
          el.classList.add("mb-flash");
          window.setTimeout(() => el.classList.remove("mb-flash"), 2200);
        }
        clearFocusItem();
      },
      reduced ? 50 : phase === "opening" ? COVER_MS - 150 : 50,
    );
    return () => window.clearTimeout(t);
  }, [focusItem, phase, reduced, clearFocusItem]);

  const baseIndex = flip ? (flip.dir === 1 ? flip.to : flip.from) : cur;
  const sheetIndex = flip ? (flip.dir === 1 ? flip.from : flip.to) : -1;
  const shown = flip ? flip.to : cur;

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? cur + 1 : cur - 1);
  };

  return (
    <div
      ref={dialogRef}
      className="mb-overlay"
      data-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label={`Menü — ${cats[shown]?.name ?? ""}`}
      tabIndex={-1}
    >
      <div className="mb-bar">
        <button type="button" className="mb-icon-btn" onClick={onClose} aria-label="İçindekilere dön">
          <MenuGlyph name="grid" size={20} />
        </button>
        <div ref={chipsRef} className="mb-chips no-scrollbar" role="tablist" aria-label="Menü bölümleri">
          {cats.map((c, i) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={i === shown}
              data-i={i}
              className="mb-chip"
              onClick={() => go(i)}
            >
              {c.name}
            </button>
          ))}
        </div>
        <button type="button" className="mb-icon-btn" onClick={onClose} aria-label="Menüyü kapat">
          <MenuGlyph name="close" size={20} />
        </button>
      </div>

      <div className="mb-stage">
        <div className="mb-spread">
        <Contents cats={cats} brand={brand} active={shown} onGo={go} />
        <div className="mb-book">
          <div ref={baseRef} className="mb-scroller" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <Page cat={cats[baseIndex]} index={baseIndex} cats={cats} brand={brand} picks={picks} onGo={go} />
          </div>

          {flip && <div key={`u${flip.key}`} className="mb-under-shade" data-dir={flip.dir} aria-hidden />}
          {flip && (
            <div key={`s${flip.key}`} className="mb-sheet" data-dir={flip.dir} aria-hidden inert>
              <div className="mb-face mb-front">
                <div ref={sheetRef} className="mb-scroller mb-static">
                  <Page cat={cats[sheetIndex]} index={sheetIndex} cats={cats} brand={brand} picks={picks} />
                </div>
                <span className="mb-shade" />
              </div>
              <div className="mb-face mb-back">
                <span className="mb-back-paper" />
              </div>
            </div>
          )}

          {(phase === "opening" || phase === "closing") && (
            <>
              <div className="mb-under-shade mb-cover-shade" data-anim={phase} aria-hidden />
              <div className="mb-sheet mb-cover" data-anim={phase} aria-hidden inert>
                <div className="mb-face mb-front">
                  <Cover brand={brand} />
                  <span className="mb-shade" />
                </div>
                <div className="mb-face mb-back">
                  <span className="mb-endpaper" />
                </div>
              </div>
            </>
          )}
        </div>
        </div>
        {hint && (
          <p className="mb-hint" aria-hidden>
            <MenuGlyph name="left" size={14} /> Sayfa çevirmek için kaydırın <MenuGlyph name="right" size={14} />
          </p>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── İçindekiler (geniş ekranda sol sayfa) ───────────────────────── */

function Contents({ cats, brand, active, onGo }: { cats: MenuCategory[]; brand: string; active: number; onGo: (i: number) => void }) {
  return (
    <nav className="mb-left" aria-label="İçindekiler">
      <div className="mb-left-inner">
        <div className="mb-left-head">
          <MenuGlyph name="leaf" size={30} strokeWidth={1.1} />
          <p className="mb-left-brand heading">{brand}</p>
          <p className="mb-eyebrow">İçindekiler</p>
        </div>
        <ol className="mb-toc">
          {cats.map((c, i) => (
            <li key={c.id}>
              <button type="button" aria-current={i === active ? "page" : undefined} onClick={() => onGo(i)}>
                <span className="mb-toc-num">{pad(i + 1)}</span>
                <span className="mb-toc-name">{c.name}</span>
                <span className="mb-dots" aria-hidden />
                <span className="mb-toc-count">{c.items.length}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mb-colophon">Midyat</p>
      </div>
    </nav>
  );
}

/* ───────────────────────── Kapak ───────────────────────── */

function Cover({ brand }: { brand: string }) {
  return (
    <div className="mb-cover-face">
      <span className="mb-cover-frame" />
      <div className="mb-cover-center">
        <MenuGlyph name="leaf" size={54} strokeWidth={1} />
        <span className="mb-cover-rule" />
        <p className="mb-cover-brand heading">{brand}</p>
        <p className="mb-cover-label">MENÜ</p>
        <span className="mb-cover-rule" />
        <p className="mb-cover-city">MİDYAT</p>
      </div>
    </div>
  );
}

/* ───────────────────────── Sayfa ───────────────────────── */

function Page({
  cat,
  index,
  cats,
  brand,
  picks,
  onGo,
}: {
  cat: MenuCategory;
  index: number;
  cats: MenuCategory[];
  brand: string;
  picks: Set<string>;
  onGo?: (i: number) => void;
}) {
  if (!cat) return null;
  const cv = coverOf(cat.id);
  const prev = cats[index - 1];
  const next = cats[index + 1];
  return (
    <article className="mb-paper">
      {cv.image ? (
        <div className="mb-hero">
          <Image
            src={cv.image}
            alt=""
            fill
            sizes="(max-width: 680px) 100vw, 640px"
            quality={75}
            className="object-cover"
            style={{ objectPosition: `50% ${cv.focusY ?? 50}%` }}
          />
          <span className="mb-hero-fade" />
        </div>
      ) : (
        <div className="mb-medallion">
          <MenuGlyph name={cv.icon} size={40} strokeWidth={1.15} />
        </div>
      )}

      <header className="mb-head">
        <p className="mb-eyebrow">Bölüm {pad(index + 1)}</p>
        <h2 className="mb-title heading">{cat.name}</h2>
        <div className="mb-ornament" aria-hidden>
          <span />
          <MenuGlyph name="leaf" size={18} strokeWidth={1.2} />
          <span />
        </div>
      </header>

      <ul className="mb-items">
        {cat.items.map((it) => (
          <li key={it.id} id={`mb-item-${it.id}`} className="mb-item">
            <div className="mb-row">
              <span className="mb-name">
                {it.name}
                {picks.has(it.id) && <span className="mb-badge">Şefin Seçimi</span>}
              </span>
              {it.price !== null && <span className="mb-dots" aria-hidden />}
              {it.price !== null && (
                <span className="mb-price">
                  {fmt(it.price)}
                  <small>₺</small>
                  {it.note && <em>/ {it.note}</em>}
                </span>
              )}
            </div>
            {it.description && <p className="mb-desc">{it.description}</p>}
          </li>
        ))}
      </ul>

      <footer className="mb-foot">
        <button type="button" className="mb-nav" disabled={!prev} onClick={() => onGo?.(index - 1)} tabIndex={onGo ? 0 : -1}>
          <MenuGlyph name="left" size={18} />
          <span className="mb-nav-text">
            <small>Önceki</small>
            {prev?.name ?? "—"}
          </span>
        </button>
        <span className="mb-pageno">
          {pad(index + 1)} <i>/</i> {pad(cats.length)}
        </span>
        <button type="button" className="mb-nav mb-nav-next" disabled={!next} onClick={() => onGo?.(index + 1)} tabIndex={onGo ? 0 : -1}>
          <span className="mb-nav-text">
            <small>Sonraki</small>
            {next?.name ?? "—"}
          </span>
          <MenuGlyph name="right" size={18} />
        </button>
      </footer>
      <p className="mb-colophon">{brand}</p>
    </article>
  );
}
