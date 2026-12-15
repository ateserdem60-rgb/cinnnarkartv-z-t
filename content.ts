import { z } from "zod";
import { isAllowedMapUrl, isAllowedVideoUrl, isSafeMediaUrl } from "./urls";

/* ───────────────────────── Sabitler ───────────────────────── */

export const HEADING_FONTS = {
  cormorant: { label: "Cormorant Garamond", cssVar: "var(--font-cormorant)" },
  playfair: { label: "Playfair Display", cssVar: "var(--font-playfair)" },
  dmsans: { label: "DM Sans", cssVar: "var(--font-dmsans)" },
  inter: { label: "Inter", cssVar: "var(--font-inter)" },
} as const;
export type HeadingFont = keyof typeof HEADING_FONTS;

export const TREES = ["cinar", "cam", "mese"] as const;
export type Tree = (typeof TREES)[number];
export const TREE_LABELS: Record<Tree, string> = {
  cinar: "Çınar",
  cam: "Çam",
  mese: "Meşe",
};

export const PRESETS = {
  cinar: {
    label: "Çınar Gölgesi",
    note: "Zeytin yeşili, krem ve ince çınar yaprağı deseni",
    mode: "light",
    bgColor: "#F3EEE2",
    accentColor: "#566B34",
    cardOpacity: 0.72,
    overlay: 0.1,
    background: { kind: "pattern", tree: "cinar" },
  },
  cam: {
    label: "Çam Ormanı",
    note: "Koyu çam yeşili, açık taş tonları ve seyrek çam siluetleri",
    mode: "light",
    bgColor: "#E7E6DF",
    accentColor: "#1F4031",
    cardOpacity: 0.74,
    overlay: 0.12,
    background: { kind: "wallpaper", tree: "cam" },
  },
  mese: {
    label: "Meşe ve Toprak",
    note: "Toprak kahvesi, sıcak krem ve hafif meşe yaprağı dokusu",
    mode: "light",
    bgColor: "#F4EADA",
    accentColor: "#6E4A2C",
    cardOpacity: 0.74,
    overlay: 0.08,
    background: { kind: "pattern", tree: "mese" },
  },
  aksam: {
    label: "Orman Akşamı",
    note: "Koyu yeşil, karartılmış arka plan ve sıcak amber vurgular",
    mode: "dark",
    bgColor: "#12231A",
    accentColor: "#D6A24A",
    cardOpacity: 0.62,
    overlay: 0.45,
    background: { kind: "wallpaper", tree: "cinar" },
  },
} as const;
export type PresetKey = keyof typeof PRESETS;

/* ───────────────────────── Şema ───────────────────────── */

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Renk #RRGGBB biçiminde olmalı (örn. #2F4A2C).");

const mediaUrl = z
  .string()
  .max(1000)
  .refine((v) => v === "" || isSafeMediaUrl(v), "Medya adresi geçersiz. Dosyayı panelden yükleyin.");

const id = z.string().min(1).max(64);

const text = (label: string, max: number, required = false) => {
  const base = z.string().trim().max(max, `${label} en fazla ${max} karakter olabilir.`);
  return required ? base.min(1, `${label} boş bırakılamaz.`) : base;
};

export const menuItemSchema = z.object({
  id,
  name: text("Ürün adı", 80, true),
  description: text("Açıklama", 240),
  note: text("Not", 40), // örn. "adet"
  price: z
    .number({ message: "Fiyat sayı olmalı." })
    .min(0, "Fiyat negatif olamaz.")
    .max(100000, "Fiyat çok yüksek görünüyor.")
    .nullable(),
  hidden: z.boolean(),
});

export const menuCategorySchema = z.object({
  id,
  name: text("Kategori adı", 60, true),
  hidden: z.boolean(),
  items: z.array(menuItemSchema).max(200),
});

export const videoSchema = z
  .object({
    id,
    title: text("Video başlığı", 100, true),
    source: z.enum(["upload", "youtube", "vimeo"]),
    url: z.string().trim().max(1000),
    posterUrl: mediaUrl,
    hidden: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.url) {
      ctx.addIssue({ code: "custom", path: ["url"], message: "Video kaynağı boş bırakılamaz." });
      return;
    }
    if (v.source === "upload" && !isSafeMediaUrl(v.url)) {
      ctx.addIssue({ code: "custom", path: ["url"], message: "MP4 dosyasını panelden yükleyin." });
    }
    if (v.source !== "upload" && !isAllowedVideoUrl(v.url, v.source)) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message:
          v.source === "youtube"
            ? "Yalnızca https:// ile başlayan YouTube bağlantıları kabul edilir."
            : "Yalnızca https:// ile başlayan Vimeo bağlantıları kabul edilir.",
      });
    }
  });

export const contentSchema = z.object({
  version: z.literal(1),
  general: z.object({
    brandName: text("Marka adı", 60, true),
    headingFont: z.enum(["cormorant", "playfair", "dmsans", "inter"]),
    heroImage: z.object({
      url: mediaUrl,
      alt: text("Alternatif metin", 160),
      focusX: z.number().min(0).max(100),
      focusY: z.number().min(0).max(100),
      isSample: z.boolean(),
    }),
    /**
     * Ana sayfa kapağı: "video" tanıtım filmi (sessiz, döngü), "slideshow" yemek görselleri, "photo" dış cephe fotoğrafı.
     * Yemek slaytı ayrıca Şefin Tavsiyeleri sayfasının kapağında oynar.
     */
    heroMode: z.enum(["video", "photo", "slideshow"]),
    heroVideo: z
      .object({
        url: mediaUrl,
        posterUrl: mediaUrl,
      })
      .default({ url: "", posterUrl: "" }),
    slideSeconds: z.number().min(2, "Slayt süresi en az 2 saniye.").max(15, "Slayt süresi en fazla 15 saniye."),
    heroSlides: z
      .array(
        z.object({
          id,
          url: mediaUrl.refine((v) => v !== "", "Slayt görseli yüklenmedi."),
          caption: text("Slayt yazısı", 60),
          alt: text("Slayt alternatif metni", 160),
          focusY: z.number().min(0).max(100).default(50),
        }),
      )
      .max(16, "En fazla 16 slayt eklenebilir."),
  }),
  appearance: z.object({
    preset: z.enum(["cinar", "cam", "mese", "aksam"]),
    mode: z.enum(["light", "dark"]),
    bgColor: hex,
    accentColor: hex,
    cardOpacity: z.number().min(0.35, "Saydamlık en az %35 olmalı.").max(0.98),
    overlay: z.number().min(0).max(0.8, "Karartma en fazla %80 olabilir."),
    background: z.object({
      kind: z.enum(["solid", "pattern", "wallpaper", "custom"]),
      tree: z.enum(TREES),
      customUrl: mediaUrl,
    }),
  }),
  chef: z
    .object({
      enabled: z.boolean(),
      title: text("Başlık", 60, true),
      intro: text("Giriş metni", 280),
      items: z
        .array(
          z.object({
            id,
            name: text("Yemek adı", 80, true),
            description: text("Açıklama", 280),
            tag: text("Etiket", 30),
            image: mediaUrl.refine((v) => v !== "", "Yemek görseli yüklenmedi."),
            focusY: z.number().min(0).max(100),
            hidden: z.boolean(),
          }),
        )
        .max(12, "En fazla 12 öneri eklenebilir."),
    })
    .default({ enabled: false, title: "Şefin Tavsiyeleri", intro: "", items: [] }),
  menu: z.object({
    categories: z.array(menuCategorySchema).max(40),
    pdfUrl: mediaUrl,
    externalUrl: z
      .string()
      .trim()
      .max(500)
      .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Dijital menü bağlantısı https:// ile başlamalı."),
  }),
  videos: z.array(videoSchema).max(20),
  contact: z.object({
    phone: z
      .string()
      .trim()
      .max(25)
      .refine((v) => v === "" || /^[+0-9 ()-]{7,25}$/.test(v), "Telefon yalnızca rakam, boşluk, +, ( ) ve - içerebilir."),
    address: text("Adres", 240),
    googleMapsUrl: z
      .string()
      .trim()
      .max(1000)
      .refine((v) => v === "" || isAllowedMapUrl(v, "google"), "Google Maps bağlantısı https:// ile başlamalı ve Google alan adına ait olmalı."),
    appleMapsUrl: z
      .string()
      .trim()
      .max(1000)
      .refine((v) => v === "" || isAllowedMapUrl(v, "apple"), "Apple Haritalar bağlantısı https://maps.apple.com ile başlamalı."),
    mapsAreDemo: z.boolean(),
    instagramUrl: z
      .string()
      .trim()
      .max(200)
      .refine((v) => v === "" || /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/.test(v), "Instagram bağlantısı https://www.instagram.com/kullaniciadi biçiminde olmalı.")
      .default(""),
  }),
  card: z.object({
    siteUrl: z
      .string()
      .trim()
      .max(300)
      .refine((v) => v === "" || /^https:\/\/[^\s/]+(\/[^\s]*)?$/i.test(v), "Site adresi https:// ile başlamalı."),
    widthMm: z.number().min(40, "Genişlik en az 40 mm.").max(120, "Genişlik en fazla 120 mm."),
    heightMm: z.number().min(30, "Yükseklik en az 30 mm.").max(120, "Yükseklik en fazla 120 mm."),
    bleedMm: z.number().min(0).max(6, "Taşma payı en fazla 6 mm."),
    showPhone: z.boolean(),
  }),
});

export type SiteContent = z.infer<typeof contentSchema>;
export type MenuCategory = z.infer<typeof menuCategorySchema>;
export type MenuItem = z.infer<typeof menuItemSchema>;
export type Video = z.infer<typeof videoSchema>;

/** Zod hatalarını panelde gösterilecek okunaklı Türkçe listeye çevirir. */
export function formatIssues(err: z.ZodError): { path: string; message: string }[] {
  return err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
}

/* ───────────────────────── Başlangıç içeriği ───────────────────────── */

// Menü; işletmenin basılı menülerinden (Aralık 2026) fiyatlarıyla aktarıldı.
// Öğe biçimi: "Ad" ya da [ad, fiyat (₺, yoksa null), açıklama?, not?]. Fiyatı null olan üründe fiyat gösterilmez.
// Not alanı fiyatın yanında küçük yazılır (örn. "adet").
type SeedItem = string | [string, number | null, string?, string?];
const SEED_MENU: [string, SeedItem[]][] = [
  [
    "Izgara Çeşitleri",
    [
      ["Karışık Izgara", 800, "Adana, kuşbaşı, pirzola, tavuk ve kanat; közlenmiş sebzelerle"],
      ["Adana Kebap", 450],
      ["Urfa Kebap", 450],
      ["Kuşbaşı", 550],
      ["Pirzola", 600],
      ["Patlıcanlı Kebap", 550],
      ["Domatesli Kebap", 550],
      ["Ciğer Şiş", 450],
      ["Tavuk Şiş", 400],
      ["Tavuk Kanat", 400],
    ],
  ],
  [
    "Dürüm & Saç Tava",
    [
      ["Tavuk Dürüm", 200],
      ["Adana Dürüm", 250],
      ["Ciğer Dürüm", null],
      ["Et Saç Tava", 550],
      ["Tavuk Saç Tava", 400],
    ],
  ],
  [
    "Yöresel Yemekler",
    [
      ["Günün Çorbası", 150],
      ["Irok", 70, "İçli köfte", "adet"],
      ["Şenbusek", 70, "Kıymalı yöresel börek", "adet"],
      ["Sebzeli Yemek", 400],
      ["Güveç", null],
      ["Midyat Tabağı", null, "İçli köfte, şenbusek, pilav ve yöresel yemek bir arada"],
    ],
  ],
  [
    "Pide & Lahmacun",
    ["Lahmacun", "Sade Kaşarlı Pide", "Kıymalı Pide", "Kuşbaşılı Pide", "Kuşbaşılı Kaşarlı Pide", "Kavurmalı Pide", "Kaşarlı Sucuklu Pide", "Karışık Pide"],
  ],
  ["Pizzalar", ["Karışık Pizza", "Sucuklu Pizza", "Ton Balıklı Pizza", "Kavurmalı Pizza", "Margarita"]],
  [
    "Aperatifler",
    [
      ["Tost Çeşitleri", 250, "Kaşarlı, yumurtalı, karışık"],
      ["Yoğurtlu Kızartma", 250],
      ["Sigara Böreği", null],
      ["Soğan Halkası", null],
      ["Nugget", null],
    ],
  ],
  [
    "Tatlılar",
    [
      ["San Sebastian Cheesecake", 230],
      ["Frambuazlı Cheesecake", 200],
      ["Limonlu Cheesecake", 200],
      ["Tiramisu", 240],
      ["Fıstık Rüyası", 230],
      ["Sufle", 200],
      ["Waffle Çeşitleri", 200],
      ["Fırında Sütlaç", null],
      ["Kase Dondurma", 300],
      ["Meyve Tabağı", null],
      ["Çerez Tabağı", 300],
      ["Şefin Tatlısı", null, "Güne özel"],
    ],
  ],
  [
    "Kahveler",
    [
      ["Türk Kahvesi", 100],
      ["Damla Sakızlı Türk Kahvesi", 130],
      ["Yöresel Kahve Çeşitleri", 130, "Dibek, Kürt, Süryani, mırra"],
      ["Damla Sakızlı Dibek Kahvesi", 130],
      ["Menengiç Kahvesi", 130],
      ["Espresso", 130],
      ["Double Espresso", 260],
      ["Cappuccino", 150],
      ["Filtre Kahve", 130],
      ["Nescafé", 150],
    ],
  ],
  [
    "Sıcak İçecekler",
    [
      ["Çay", 20],
      ["Bitki Çayları", 120],
      ["Nane Limon", 120],
      ["Salep", 130],
      ["Sıcak Çikolata", 130],
      ["Beyaz Sıcak Çikolata", 150],
      ["Ballı Süt", 150],
    ],
  ],
  [
    "Soğuk Kahve & Shake",
    [
      ["Ice Latte", 180],
      ["Ice Vanilya Latte", 180],
      ["Ice Caramel Latte", 180],
      ["Ice Caramel Macchiato", 180],
      ["Ice Mocha", 180],
      ["Ice White Chocolate Mocha", 180],
      ["Ice Americano", 180],
      ["Frappe", 180, "Klasik, çikolatalı, karamelli"],
      ["Milkshake", 180, "Çilek, muz, çikolata, vanilya, orman meyveli"],
      ["Frozen", 180, "Çilek, yeşil elma, karpuz, kivi, mango"],
      ["Smoothie", 180],
      ["Mojito Çeşitleri", 180],
      ["Soğuk Çikolata", 180],
      ["Soğuk Beyaz Çikolata", 180],
    ],
  ],
  [
    "Soğuk İçecekler",
    [
      ["Limonata", 100],
      ["Ayran", 50],
      ["Şalgam", 80],
      ["Kutu İçecekler", 100, "Cola, Fanta, Sprite"],
      ["Fuse Tea Çeşitleri", 100],
      ["Meyveli Soda", 50],
      ["Soda", 50],
      ["Su", 30],
    ],
  ],
  [
    "Nargile",
    [["Nargile", 500, "Çift elma, karpuz, kavun, limon, çilek, pişmiş şeftali, tarçın sakız, Love 66, Lady Killer, Okyanus, Dejavu ve diğer aromalar"]],
  ],
];

/**
 * Menü kitabındaki kategori kartlarının görselleri (kategori kimliğine göre).
 * Görseli olmayan kategoriler altın çizgi simgeyle gösterilir; simge kimliği `icon` alanındadır.
 */
export const MENU_COVERS: Record<string, { image?: string; focusY?: number; icon: string }> = {
  "izgara-cesitleri": { image: "/slayt/01-karisik-izgara.jpg", focusY: 50, icon: "grill" },
  "durum-sac-tava": { image: "/sef/06-sac-tava.jpg", focusY: 55, icon: "pan" },
  "yoresel-yemekler": { image: "/sef/07-midyat-tabagi.jpg", focusY: 50, icon: "pot" },
  "pide-lahmacun": { icon: "pide" },
  pizzalar: { icon: "pizza" },
  aperatifler: { image: "/slayt/04-tost.jpg", focusY: 55, icon: "snack" },
  tatlilar: { image: "/slayt/10-meyve-sunumu.jpg", focusY: 55, icon: "cake" },
  kahveler: { icon: "coffee" },
  "sicak-icecekler": { icon: "tea" },
  "soguk-kahve-shake": { icon: "iced" },
  "soguk-icecekler": { image: "/slayt/08-limonata.jpg", focusY: 65, icon: "glass" },
  nargile: { icon: "hookah" },
};

/** Panelde "Güncel menüyü yükle" düğmesiyle de kullanılan başlangıç menüsü. */
export function seedMenuCategories() {
  return createDefaultContent().menu.categories;
}

/**
 * İşletmenin Google Haritalar kaydındaki konum (Çınar Cafe & Restaurant, Midyat):
 * 37.4126147, 41.3757032. Apple bağlantısı da aynı koordinata yol tarifi verir.
 */
export const VENUE_COORDS = { lat: 37.4126147, lng: 41.3757032 };
export const VERIFIED_MAPS = {
  googleMapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${VENUE_COORDS.lat}%2C${VENUE_COORDS.lng}`,
  appleMapsUrl: `https://maps.apple.com/?daddr=${VENUE_COORDS.lat},${VENUE_COORDS.lng}&dirflg=d`,
};

/**
 * Kapak slaytı: ilk karede mekânın girişi, ardından işletmenin kendi yemek fotoğrafları.
 * Dosyalar public/slayt/ altındadır. focusY: dikey odak (%), yemeğin karede kalması için.
 */
export const SEED_SLIDES: { id: string; url: string; caption: string; alt: string; focusY: number }[] = [
  { id: "giris", url: "/mekan/cinar-dis-cephe.png", caption: "Çınar Restaurant & Cafe", alt: "Gece ışıklandırmasıyla Çınar Restaurant & Cafe girişi ve tabelası", focusY: 60 },
  { id: "karisik-izgara", url: "/slayt/01-karisik-izgara.jpg", caption: "Karışık Izgara", alt: "Ahşap tabakta Adana kebap, tavuk şiş, kanat ve közlenmiş sebzeli karışık ızgara", focusY: 50 },
  { id: "kahvalti", url: "/slayt/02-bahcede-kahvalti.jpg", caption: "Bahçemizde Kahvaltı", alt: "Ağaçlar arasındaki bahçede kurulmuş kahvaltı masası", focusY: 70 },
  { id: "adana-pirzola", url: "/slayt/03-adana-pirzola.jpg", caption: "Adana Kebap & Pirzola", alt: "Ahşap tahta üzerinde Adana kebap, kuzu pirzola ve közlenmiş domates", focusY: 55 },
  { id: "tost", url: "/slayt/04-tost.jpg", caption: "Tost Çeşitleri", alt: "Patates kızartması ve garnitürle servis edilen kaşarlı tost", focusY: 55 },
  { id: "izgara-yakin", url: "/slayt/05-izgara-yakin.jpg", caption: "Közde Pişen Lezzetler", alt: "Közlenmiş biber ve soğanla karışık ızgara yakın çekim", focusY: 50 },
  { id: "meyve-tabagi", url: "/slayt/06-meyve-tabagi.jpg", caption: "Meyve Tabağı", alt: "Bahçede servis edilen süslemeli meyve tabakları", focusY: 60 },
  { id: "izgara-tahtasi", url: "/slayt/07-izgara-tahtasi.jpg", caption: "Izgara Tahtası", alt: "Uzun ahşap tahtada Adana kebap, tavuk ve pirzoladan oluşan ızgara", focusY: 55 },
  { id: "limonata", url: "/slayt/08-limonata.jpg", caption: "Limonata", alt: "Bahçede çiçek ve naneyle süslenmiş iki bardak limonata", focusY: 65 },
  { id: "izgara-tabagi", url: "/slayt/09-izgara-tabagi.jpg", caption: "Karışık Izgara Tabağı", alt: "Közlenmiş biber, soğan ve salatayla karışık ızgara tabağı", focusY: 80 },
  { id: "meyve-sunumu", url: "/slayt/10-meyve-sunumu.jpg", caption: "Meyve Sunumu", alt: "Karpuz, kavun ve kirazla hazırlanmış meyve sunumu", focusY: 55 },
  { id: "kuzu-pirzola", url: "/slayt/11-kuzu-pirzola.jpg", caption: "Kuzu Pirzola", alt: "Ahşap tahtada kuzu pirzola ve Adana kebap", focusY: 60 },
  { id: "adana-kebap", url: "/slayt/12-adana-kebap.jpg", caption: "Adana Kebap", alt: "Közlenmiş biberle servis edilen Adana kebap", focusY: 45 },
];

/** Ana sayfada Şefin Tavsiyeleri ekranını açan bağlantı (yandan kayan ekran). */
export const CHEF_HASH = "#sefin-tavsiyeleri";

/** İşletmenin Instagram hesabı. */
export const INSTAGRAM_URL = "https://www.instagram.com/cinarcafe.midyat/";

/** Ana sayfa kapağındaki tanıtım filmi (67 sn, 720×1280, sesli; tarayıcı izin vermezse sessiz başlar). */
export const VENUE_VIDEO = {
  url: "/video/cinar-tanitim.mp4",
  posterUrl: "/video/cinar-tanitim-kapak.jpg",
};

/**
 * Şefin Tavsiyeleri. Açıklamalar fotoğraflarda görünenlere göre yazılmıştır;
 * işletme tarifine göre bu dosyadan (veya panelden) düzeltilebilir.
 */
export const SEED_CHEF = {
  enabled: true,
  title: "Şefin Tavsiyeleri",
  intro: "Mutfağımızdan, şefimizin sizin için seçtiği lezzetler.",
  items: [
    {
      id: "ozel-karisik-izgara",
      name: "Özel Karışık Izgara",
      description: "Adana kebap, tavuk şiş, kanat ve kuşbaşı; közlenmiş domates, biber ve sumaklı soğanla lavaş üzerinde.",
      tag: "Şefin İmzası",
      image: "/sef/01-ozel-karisik-izgara.jpg",
      focusY: 50,
      hidden: false,
    },
    {
      id: "meyve-tabagi",
      name: "Meyve Tabağı",
      description: "Mevsim meyveleriyle hazırlanan, karpuz oymalarıyla süslenmiş paylaşımlık sunum.",
      tag: "Paylaşımlık",
      image: "/sef/02-meyve-tabagi.jpg",
      focusY: 62,
      hidden: false,
    },
    {
      id: "serpme-kahvalti",
      name: "Serpme Kahvaltı",
      description: "Menemen, sahanda yumurta, peynirler, zeytin, reçel ve çıtır lezzetlerle bahçede kurulan zengin kahvaltı sofrası.",
      tag: "Bahçede",
      image: "/sef/03-serpme-kahvalti.jpg",
      focusY: 72,
      hidden: false,
    },
    {
      id: "mardin-kebap",
      name: "Mardin Kebap",
      description: "Közde pişen kebap; pide üzerinde maydanoz, közlenmiş domates ve sumaklı soğanla.",
      tag: "Yöresel",
      image: "/sef/04-mardin-kebap.jpg",
      focusY: 45,
      hidden: false,
    },
    {
      id: "midyat-tabagi",
      name: "Midyat Tabağı",
      description: "İçli köfte, börek, pilav, et ve patlıcanlı yöresel yemekle Midyat sofrasının lezzetleri tek tabakta.",
      tag: "Yöresel",
      image: "/sef/07-midyat-tabagi.jpg",
      focusY: 50,
      hidden: false,
    },
    {
      id: "mercimek-corbasi",
      name: "Mercimek Çorbası",
      description: "Pul biberli yağ ve taze limonla servis edilen geleneksel mercimek çorbası.",
      tag: "Geleneksel",
      image: "/sef/05-mercimek-corbasi.jpg",
      focusY: 60,
      hidden: false,
    },
    {
      id: "sac-tava",
      name: "Saç Tava",
      description: "Biber ve domatesle sacda pişen kuşbaşı, toprak kapta sıcak servis.",
      tag: "Ocaktan",
      image: "/sef/06-sac-tava.jpg",
      focusY: 55,
      hidden: false,
    },
  ],
};

/** İşletmenin gerçek dış cephe fotoğrafı (projeyle birlikte gelir). */
export const VENUE_HERO = {
  url: "/mekan/cinar-dis-cephe.png",
  alt: "Gece ışıklandırmasıyla Çınar Restaurant & Cafe girişi ve tabelası",
  focusX: 52,
  focusY: 62,
  isSample: false,
};

function slug(s: string) {
  return s
    .toLocaleLowerCase("tr")
    .replace(/[çc]/g, "c").replace(/ğ/g, "g").replace(/[ıi]/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function createDefaultContent(): SiteContent {
  const p = PRESETS.cinar;
  return {
    version: 1,
    general: {
      brandName: "Çınar Cafe & Restaurant",
      headingFont: "cormorant",
      heroImage: { ...VENUE_HERO },
      heroMode: "video",
      heroVideo: { ...VENUE_VIDEO },
      slideSeconds: 2,
      heroSlides: SEED_SLIDES.map((s) => ({ ...s })),
    },
    appearance: {
      preset: "cinar",
      mode: p.mode,
      bgColor: p.bgColor,
      accentColor: p.accentColor,
      cardOpacity: p.cardOpacity,
      overlay: p.overlay,
      background: { kind: p.background.kind, tree: p.background.tree, customUrl: "" },
    },
    chef: { ...SEED_CHEF, items: SEED_CHEF.items.map((i) => ({ ...i })) },
    menu: {
      categories: SEED_MENU.map(([name, items]) => {
        const cid = slug(name);
        return {
          id: cid,
          name,
          hidden: false,
          items: items.map((it, i) => {
            const [n, price = null, description = "", note = ""] = Array.isArray(it) ? it : [it];
            return { id: `${cid}-${i + 1}-${slug(n)}`.slice(0, 64), name: n, description, note, price, hidden: false };
          }),
        };
      }),
      pdfUrl: "",
      externalUrl: "",
    },
    videos: [],
    contact: {
      phone: "0547 459 00 47",
      address: "Işıklar, Şelale Parkı içi yolu, Midyat Otogar yanı, 47510 Midyat/Mardin",
      ...VERIFIED_MAPS,
      mapsAreDemo: false,
      instagramUrl: INSTAGRAM_URL,
    },
    card: {
      siteUrl: "",
      widthMm: 85,
      heightMm: 55,
      bleedMm: 3,
      showPhone: true,
    },
  };
}

/** Eski/eksik kayıtları güncel şemaya tamamlar. */
export function normalizeContent(raw: unknown): SiteContent {
  const def = createDefaultContent();
  if (!raw || typeof raw !== "object") return def;
  const r = raw as Partial<SiteContent>;
  const merged = {
    ...def,
    ...r,
    general: {
      ...def.general,
      ...(r.general ?? {}),
      heroImage: { ...def.general.heroImage, ...(r.general?.heroImage ?? {}) },
      heroVideo: { ...def.general.heroVideo, ...(r.general?.heroVideo ?? {}) },
    },
    chef: r.chef ? { ...def.chef, ...r.chef } : def.chef,
    appearance: { ...def.appearance, ...(r.appearance ?? {}), background: { ...def.appearance.background, ...(r.appearance?.background ?? {}) } },
    menu: { ...def.menu, ...(r.menu ?? {}) },
    contact: { ...def.contact, ...(r.contact ?? {}) },
    card: { ...def.card, ...(r.card ?? {}) },
    videos: r.videos ?? def.videos,
  };
  const parsed = contentSchema.safeParse(merged);
  return parsed.success ? parsed.data : def;
}

/* ───────────────────────── Yardımcılar ───────────────────────── */

const tl = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const formatTRY = (n: number) => tl.format(n);

export function telHref(phone: string) {
  const digits = phone.replace(/[^0-9+]/g, "");
  if (!digits) return "";
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("0")) return `tel:+90${digits.slice(1)}`;
  return `tel:${digits}`;
}

function luminance(hexColor: string) {
  const n = parseInt(hexColor.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrastRatio(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
/** Vurgu renginin üzerine yazılacak metin rengi (WCAG kontrastına göre). */
export function onColor(bg: string) {
  return contrastRatio(bg, "#FFFFFF") >= contrastRatio(bg, "#14201A") ? "#FFFFFF" : "#14201A";
}
