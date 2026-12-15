import type { SVGProps } from "react";

/** Menü kitabı için ince altın çizgi simgeler (24×24, currentColor). */
const PATHS: Record<string, React.ReactNode> = {
  grill: (
    <>
      <path d="M3 21 21 3" />
      <rect x="6.6" y="12.6" width="4.6" height="4.6" rx="1.4" transform="rotate(45 8.9 14.9)" />
      <rect x="10.2" y="9" width="4.6" height="4.6" rx="1.4" transform="rotate(45 12.5 11.3)" />
      <rect x="13.8" y="5.4" width="4.6" height="4.6" rx="1.4" transform="rotate(45 16.1 7.7)" />
    </>
  ),
  pan: (
    <>
      <ellipse cx="12" cy="13" rx="8" ry="3.2" />
      <path d="M4 13v1.4c0 1.9 3.6 3.4 8 3.4s8-1.5 8-3.4V13M1.8 12.4H4M20 12.4h2.2" />
      <path d="M10 8.6c0-1.2 1-1.4 1-2.6M13.6 8.6c0-1.2 1-1.4 1-2.6" />
    </>
  ),
  pot: (
    <>
      <path d="M5 11h14v2.5a7 7 0 0 1-14 0z" />
      <path d="M3 11h18M9.5 8h5M12 8V6" />
      <path d="M8 21h8" />
    </>
  ),
  pide: (
    <>
      <path d="M1.8 12 5 9.6c2-1.4 4.4-2.1 7-2.1s5 .7 7 2.1l3.2 2.4L19 14.4c-2 1.4-4.4 2.1-7 2.1s-5-.7-7-2.1z" />
      <path d="M5.6 12c1.8-1.3 3.9-2 6.4-2s4.6.7 6.4 2c-1.8 1.3-3.9 2-6.4 2s-4.6-.7-6.4-2z" />
      <circle cx="9.4" cy="12" r=".7" />
      <circle cx="12" cy="11.4" r=".7" />
      <circle cx="14.6" cy="12.3" r=".7" />
    </>
  ),
  pizza: (
    <>
      <path d="M12 3 3.5 19.5c5.4 2 11.6 2 17 0z" />
      <path d="M5.2 16.4c4.3 1.3 9.3 1.3 13.6 0" />
      <circle cx="11.6" cy="10.5" r=".9" />
      <circle cx="9.6" cy="14.4" r=".9" />
      <circle cx="13.9" cy="14" r=".9" />
    </>
  ),
  snack: (
    <>
      <path d="M6.5 10h11l-1.6 10.5H8.1z" />
      <path d="M8.2 10V4.6M10.7 10V3.4M13.2 10V4M15.7 10V5.2" />
    </>
  ),
  cake: (
    <>
      <path d="M4 20.5h16v-8H4z" />
      <path d="M4 15.5c2 1.4 3.9 1.4 5.3 0 1.4 1.4 3.4 1.4 5.4 0 1.4 1.4 3.3 1.4 5.3 0" />
      <path d="M12 12.5V9.5" />
      <path d="M12 7.6c-.8-.7-.8-1.7 0-2.6.8.9.8 1.9 0 2.6z" />
    </>
  ),
  coffee: (
    <>
      <path d="M4 9h13v4.5a5.5 5.5 0 0 1-5.5 5.5h-2A5.5 5.5 0 0 1 4 13.5z" />
      <path d="M17 10.5h1.4a2.6 2.6 0 0 1 0 5.2H17" />
      <path d="M8.2 6.2c0-1 1-1.1 1-2.2M12 6.2c0-1 1-1.1 1-2.2" />
      <path d="M3 21.5h15" />
    </>
  ),
  tea: (
    <>
      <path d="M7.8 3.5h8.4l-1.3 6.8c-.3 1.4-.3 2.5 0 3.9l1.3 5.8H7.8l1.3-5.8c.3-1.4.3-2.5 0-3.9z" />
      <path d="M9 8.5h6" />
      <path d="M5.5 21.5h13" />
    </>
  ),
  iced: (
    <>
      <path d="M6 7.5h12l-1.5 13.5h-9z" />
      <path d="M13.2 7.5 15.6 2.8H18" />
      <rect x="8.8" y="11" width="3" height="3" rx=".6" />
      <rect x="12.2" y="14.3" width="2.8" height="2.8" rx=".6" />
    </>
  ),
  glass: (
    <>
      <path d="M6.5 6h11l-1.2 14.2a1.5 1.5 0 0 1-1.5 1.3H9.2a1.5 1.5 0 0 1-1.5-1.3z" />
      <path d="M7 11.5h10" />
      <path d="M14.5 6a3 3 0 1 1 5.6-1.5" />
    </>
  ),
  hookah: (
    <>
      <path d="M9 2.8h6l-1 2.6h-4z" />
      <path d="M12 5.4v6.2M10 11.6h4" />
      <path d="M9.6 13.2C7.2 14.2 6 16.1 6 17.8a3.7 3.7 0 0 0 3.7 3.7h4.6a3.7 3.7 0 0 0 3.7-3.7c0-1.7-1.2-3.6-3.6-4.6" />
      <path d="M15.6 9.2c1.8 0 2.9.9 2.9 2.4 0 1.3.9 2 2.3 2" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  leaf: (
    <>
      <path d="M12 21V9" />
      <path d="M12 9c-3.5-1-6-3.6-6-6.5 3.4 0 6 2.2 6 6.5zM12 9c3.5-1 6-3.6 6-6.5-3.4 0-6 2.2-6 6.5z" />
      <path d="M12 14c-3.2-.4-5.6-2.4-6.5-5 3 .1 5.6 2 6.5 5zM12 14c3.2-.4 5.6-2.4 6.5-5-3 .1-5.6 2-6.5 5z" />
    </>
  ),
};

export function MenuGlyph({ name, size = 24, strokeWidth = 1.35, ...rest }: { name: string; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {PATHS[name] ?? PATHS.leaf}
    </svg>
  );
}
