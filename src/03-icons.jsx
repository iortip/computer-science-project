/* ============================================================
   03-icons.jsx — рукописные SVG-иконки
   24×24, stroke 1.6, currentColor, round caps, без заливок
   (заливка только у точек-акцентов).
   Оптическая компенсация: круглые контуры крупнее квадратных на 0.3px
   (r = 10.3 против квадрата с полустороной 10 — см. clock/search).
   ============================================================ */

function Svg({ size, className, children, viewBox }) {
  return (
    <svg
      className={className ? 'ico ' + className : 'ico'}
      width={size || 20}
      height={size || 20}
      viewBox={viewBox || '0 0 24 24'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/* --- тематические --- */
const IcoSystems = (p) => (
  <Svg {...p}>
    <path d="M9.2 3.5 7.4 20.5M17 3.5l-1.8 17" />
    <path d="M3.6 8.8h16.8M2.9 15.2h16.8" />
  </Svg>
);
const IcoCoding = (p) => (
  <Svg {...p}>
    <path d="M8.4 7.6 4 12l4.4 4.4M15.6 7.6 20 12l-4.4 4.4" />
    <path d="M13.4 4.8 10.6 19.2" />
  </Svg>
);
const IcoLogic = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="4.9" r="2.4" />
    <circle cx="6" cy="18.6" r="2.4" />
    <circle cx="18" cy="18.6" r="2.4" />
    <path d="M12 7.3v3.6M12 10.9H6v5.3M12 10.9h6v5.3" />
  </Svg>
);
const IcoAlgo = (p) => (
  <Svg {...p}>
    <rect x="3.2" y="4" width="7.6" height="5.2" rx="1.7" />
    <rect x="13.2" y="14.8" width="7.6" height="5.2" rx="1.7" />
    <path d="M7 9.2v3.6a2 2 0 0 0 2 2h4.2" />
    <path d="M11.6 12.6 13.4 14.8l-1.8 2.2" />
  </Svg>
);

/* --- UI --- */
const IcoArrowRight = (p) => (
  <Svg {...p}>
    <path d="M4.5 12h14M13 6.4l5.6 5.6L13 17.6" />
  </Svg>
);
const IcoArrowLeft = (p) => (
  <Svg {...p}>
    <path d="M19.5 12h-14M11 6.4 5.4 12l5.6 5.6" />
  </Svg>
);
const IcoChevronDown = (p) => (
  <Svg {...p}>
    <path d="m6.4 9.4 5.6 5.4 5.6-5.4" />
  </Svg>
);
const IcoChevronRight = (p) => (
  <Svg {...p}>
    <path d="m9.4 6.2 5.4 5.8-5.4 5.8" />
  </Svg>
);
const IcoCheck = (p) => (
  <Svg {...p}>
    <path d="m4.8 12.6 4.7 4.6L19.2 7" />
  </Svg>
);
const IcoCheckCircle = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9.3" />
    <path d="m8 12.3 2.9 2.8 5.2-5.7" />
  </Svg>
);
const IcoX = (p) => (
  <Svg {...p}>
    <path d="M6.3 6.3 17.7 17.7M17.7 6.3 6.3 17.7" />
  </Svg>
);
const IcoFlame = (p) => (
  <Svg {...p}>
    <path d="M12.2 21c3.6 0 5.9-2.3 5.9-5.4 0-4.1-4.2-5.5-3.3-10.2-2.9 1.2-4.5 3.4-4.5 5.9 0-.9-.7-1.9-1.8-2.6-.5 3.2-2.3 4.4-2.3 7C6.2 18.7 8.5 21 12.2 21Z" />
  </Svg>
);
const IcoClock = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 7.4V12l3.2 2" />
  </Svg>
);
const IcoChart = (p) => (
  <Svg {...p}>
    <path d="M3.6 20.4h16.8" />
    <path d="M6.6 20.4v-6.2M12 20.4V5.2M17.4 20.4v-9" />
  </Svg>
);
const IcoMoon = (p) => (
  <Svg {...p}>
    <path d="M20.2 14.6A8.2 8.2 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8Z" />
  </Svg>
);
const IcoSun = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4.3" />
    <path d="M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5l1.5 1.5M17 17l1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5" />
  </Svg>
);
const IcoMonitor = (p) => (
  <Svg {...p}>
    <rect x="3.2" y="4.2" width="17.6" height="12.4" rx="2.2" />
    <path d="M9.2 20.4h5.6M12 16.6v3.8" />
  </Svg>
);
const IcoGear = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.1" />
    <path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M18.2 5.8l-1.7 1.7M7.5 16.5l-1.7 1.7" />
  </Svg>
);
const IcoSearch = (p) => (
  <Svg {...p}>
    <circle cx="10.9" cy="10.9" r="6.3" />
    <path d="m15.6 15.6 4.4 4.4" />
  </Svg>
);
const IcoCopy = (p) => (
  <Svg {...p}>
    <rect x="8.6" y="8.6" width="11.4" height="11.4" rx="2.4" />
    <path d="M15.4 5.9a2.4 2.4 0 0 0-2.4-2.4H6.4A2.4 2.4 0 0 0 4 5.9v6.6a2.4 2.4 0 0 0 2.4 2.4" />
  </Svg>
);
const IcoDownload = (p) => (
  <Svg {...p}>
    <path d="M12 3.6v11.2M7.9 10.9 12 15l4.1-4.1" />
    <path d="M4 16.9v1.6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.6" />
  </Svg>
);
const IcoRefresh = (p) => (
  <Svg {...p}>
    <path d="M20 12a8 8 0 1 1-2.6-5.9" />
    <path d="M20.2 4.4v4.8H15.4" />
  </Svg>
);
const IcoBulb = (p) => (
  <Svg {...p}>
    <path d="M9.4 17.6h5.2M10.4 20.6h3.2" />
    <path d="M12 3.4a5.9 5.9 0 0 0-3.4 10.7c.6.4.9 1.1.9 1.8v.3h5v-.3c0-.7.3-1.4.9-1.8A5.9 5.9 0 0 0 12 3.4Z" />
  </Svg>
);
const IcoMenu = (p) => (
  <Svg {...p}>
    <path d="M4 7.5h16M4 12h16M4 16.5h16" />
  </Svg>
);
const IcoCommand = (p) => (
  <Svg {...p}>
    <path d="M9.2 9.2h5.6v5.6H9.2z" />
    <path d="M9.2 9.2V6.6a2.6 2.6 0 1 0-2.6 2.6zM14.8 9.2V6.6a2.6 2.6 0 1 1 2.6 2.6zM9.2 14.8v2.6a2.6 2.6 0 1 1-2.6-2.6zM14.8 14.8v2.6a2.6 2.6 0 1 0 2.6-2.6z" />
  </Svg>
);
const IcoPlay = (p) => (
  <Svg {...p}>
    <path d="M8.4 5.6 18.4 12 8.4 18.4Z" />
  </Svg>
);
const IcoTarget = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.6" />
    <circle cx="12" cy="12" r="4.6" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
  </Svg>
);
const IcoTrash = (p) => (
  <Svg {...p}>
    <path d="M4.4 7.2h15.2M9.6 7.2V5.4a1.4 1.4 0 0 1 1.4-1.4h2a1.4 1.4 0 0 1 1.4 1.4v1.8" />
    <path d="M6.4 7.2 7.3 19a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.9-11.8" />
  </Svg>
);
const IcoKeyboard = (p) => (
  <Svg {...p}>
    <rect x="2.6" y="6.4" width="18.8" height="11.2" rx="2.6" />
    <path d="M6.4 10.2h.1M9.8 10.2h.1M13.2 10.2h.1M16.6 10.2h.1M8.2 14h7.6" />
  </Svg>
);
const IcoSpark = (p) => (
  <Svg {...p}>
    <path d="m12 3.4 1.6 4.7 4.7 1.6-4.7 1.6L12 16l-1.6-4.7L5.7 9.7l4.7-1.6z" />
    <path d="M18.4 16.4l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
  </Svg>
);
const IcoBook = (p) => (
  <Svg {...p}>
    <path d="M4.6 5.2A1.6 1.6 0 0 1 6.2 3.6h12.2v16.8H6.2a1.6 1.6 0 0 0-1.6 1.6z" />
    <path d="M8.4 7.6h6.2M8.4 11h4.4" />
  </Svg>
);
const IcoLayers = (p) => (
  <Svg {...p}>
    <path d="m12 3.6 8 4.2-8 4.2-8-4.2z" />
    <path d="m4.4 12.4 7.6 4 7.6-4M4.4 16.6l7.6 4 7.6-4" />
  </Svg>
);
const IcoDot = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" />
  </Svg>
);

const ICONS = {
  systems: IcoSystems,
  coding: IcoCoding,
  logic: IcoLogic,
  algo: IcoAlgo,
  arrowRight: IcoArrowRight,
  arrowLeft: IcoArrowLeft,
  chevronDown: IcoChevronDown,
  chevronRight: IcoChevronRight,
  check: IcoCheck,
  checkCircle: IcoCheckCircle,
  x: IcoX,
  flame: IcoFlame,
  clock: IcoClock,
  chart: IcoChart,
  moon: IcoMoon,
  sun: IcoSun,
  monitor: IcoMonitor,
  gear: IcoGear,
  search: IcoSearch,
  copy: IcoCopy,
  download: IcoDownload,
  refresh: IcoRefresh,
  bulb: IcoBulb,
  menu: IcoMenu,
  command: IcoCommand,
  play: IcoPlay,
  target: IcoTarget,
  trash: IcoTrash,
  keyboard: IcoKeyboard,
  spark: IcoSpark,
  book: IcoBook,
  layers: IcoLayers,
  dot: IcoDot,
};

function Icon({ name, size, className }) {
  const Cmp = ICONS[name] || IcoDot;
  return <Cmp size={size} className={className} />;
}

/* Фирменный знак: файл из assets/img внутри тёмной плитки.
   Знак белый с голубым отливом — на светлой теме без плитки был бы невидим. */
function Logo() {
  return (
    <span className="brand-tile" aria-hidden="true">
      <img className="logo-img" src="assets/img/logo-96.png" alt="" width="30" height="30" draggable="false" />
    </span>
  );
}

/* Крупный знак-якорь на главной (один раз, над H1) */
function LogoAnchor() {
  return (
    <span className="hero-brand" aria-hidden="true">
      {/* 512-источник: на retina 68 CSS px требуют минимум 136 физических */}
      <img src="assets/img/logo-512.png" alt="" width="68" height="68" draggable="false" />
    </span>
  );
}
