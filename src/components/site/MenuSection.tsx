import type { SiteContent } from "@/lib/content";
import { ExternalIcon, PdfIcon } from "./icons";
import { MenuBook } from "./MenuBook";

export function visibleMenu(c: SiteContent) {
  return c.menu.categories
    .filter((cat) => !cat.hidden)
    .map((cat) => ({ ...cat, items: cat.items.filter((i) => !i.hidden) }))
    .filter((cat) => cat.items.length > 0);
}

const key = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Şefin Tavsiyeleri'ndeki yemeklerle eşleşen menü ürünleri ("Özel Karışık Izgara" → "Karışık Izgara"). */
function chefPicks(c: SiteContent, cats: ReturnType<typeof visibleMenu>) {
  if (!c.chef.enabled) return [];
  const chef = c.chef.items.filter((i) => !i.hidden).map((i) => key(i.name));
  const ids: string[] = [];
  for (const cat of cats)
    for (const it of cat.items) {
      const k = key(it.name);
      if (k && chef.some((ch) => ch === k || ch.endsWith(` ${k}`))) ids.push(it.id);
    }
  return ids;
}

export function MenuSection({ content, headingLevel = 2 }: { content: SiteContent; headingLevel?: 1 | 2 }) {
  const cats = visibleMenu(content);
  const H = headingLevel === 1 ? "h1" : "h2";
  const { pdfUrl, externalUrl } = content.menu;
  return (
    <section id="menu" aria-labelledby="menu-baslik" className="scroll-mt-4">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="mb-kicker">{content.general.brandName}</p>
          <H id="menu-baslik" className="heading text-4xl font-semibold">Menü</H>
        </div>
        {(pdfUrl || externalUrl) && (
          <div className="flex flex-wrap gap-2">
            {pdfUrl && (
              <a className="btn btn-ghost" href={pdfUrl} target="_blank" rel="noopener">
                <PdfIcon /> PDF Menüyü Aç
              </a>
            )}
            {externalUrl && (
              <a className="btn btn-ghost" href={externalUrl} target="_blank" rel="noopener noreferrer">
                <ExternalIcon /> Dijital Menü
              </a>
            )}
          </div>
        )}
      </div>

      {cats.length === 0 ? (
        <p className="acrylic rounded-2xl p-5">Menü yakında burada olacak.</p>
      ) : (
        <MenuBook cats={cats} brand={content.general.brandName} picks={chefPicks(content, cats)} />
      )}
    </section>
  );
}
