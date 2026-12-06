/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  JEDYNE MIEJSCE Z TREŚCIAMI STRONY
 *  Teksty, linki, klipy, koncerty, booking, social media, regulamin i polityka
 *  prywatności. Komponenty niczego tu nie dopisują, tylko czytają ten plik.
 *
 *  Szukaj znaczników:  TODO  oraz  [NAWIASÓW KWADRATOWYCH]  — to miejsca
 *  do podmiany na docelowe dane przed publikacją.
 * ═══════════════════════════════════════════════════════════════════════════
 */

/* ── Ogólne ─────────────────────────────────────────────────────────────── */

export const site = {
  artist: "PALE DREAD x DEZZI",
  /** Krótki podpis pod nazwą na ekranie startowym. */
  tagline: "DO TRUMNY GWÓŹDŹ",
  /** Napis przewijany w pasku nad monitorem (styl <marquee> z 1996). */
  marquee: [
    "NOWY KLIP „INACZEJ MIAŁOBY BYĆ” JUŻ W SIECI",
    "ZAGRAJ W GRĘ I POKONAJ SPACE BABOONA",
    "BOOKING 2027 OTWARTY",
    "POZNAŃ · KLUB FILTER",
  ],
  /** Rok w stopkach modali. */
  year: 2026,
};

/* ── BIO ────────────────────────────────────────────────────────────────── */

export const bio = {
  heading: "KIM JESTEŚMY",
  photo: {
    src: "./assets/photo/duo-1200.webp",
    srcSmall: "./assets/photo/duo-640.webp",
    alt: "Pale Dread i Dezzi pod betonowym murem na tle poznańskich wieżowców",
  },
  // ┌───────────────────────────────────────────────────────────────────────┐
  // │ TEKST ZGŁOSZENIOWY: MY NAME IS POZNAŃ                                  │
  // │ Poniższe akapity to opis roboczy. Podmień je na docelowy tekst         │
  // │ ze zgłoszenia na festiwal (zachowaj tablicę: jeden string = akapit).   │
  // └───────────────────────────────────────────────────────────────────────┘
  festivalPitch: [
    "Pale Dread X Dezzi to poznański duet z pogranicza muzyki instrumentalnej i elektronicznej, w którym eksperyment bierze górę nad prostymi schematami. Punktem wyjścia do wspólnego grania jest improwizacja. W ich muzyce jest miejsce i na pulsujący acid house z funkowym pazurem, i na crunkowy groove, i na psychodeliczny trip-hop przełamany nietypowymi partiami gitar o syntezatorowym vibe’ie. Duet nieustannie miesza gatunki, zamieniając nadmiar pomysłów w unikalną, nieprzewidywalną formę.",
    "Za sterami tego projektu stoją dwie skrajne muzyczne historie. Dezzi swoje doświadczenie szlifował na rave’owych parkietach i scenach, gdzie serwował futurystyczne, rockowe brzmienie. Wraz z kolektywem Smoky Space organizował imprezy w Domu Technika i w Schronie, na których sam też grał sety. Pale Dread wywodzi się ze świata bitew freestyle’owych, lokalnych jam sessions oraz sceny nu-metalowej. Poznali się podczas jednej z imprez freestyle’owych w 3eciej Stronie Baru.",
    "Na scenie nic nie leci z laptopa. Bity i sample duet odpala na żywo z Maschine+, do tego dochodzą syntezatory i gitara.",
    "Klip „Do trumny gwóźdź” to gra w stylu Atari: postacie strzelają w kosmiczne małpy, a w solówce gitarowej walczą z bossem. „Od Dvpy strony” powstało na zajawce w poznańskim Filtrze. Tę miejscówkę polecamy każdemu, kto szuka muzycznych przygód.",
  ],
  facts: [
    ["MIASTO", "Poznań"],
    ["SKŁAD", "Pale Dread, Dezzi"],
    ["GATUNEK", "acid house / crunk / trip-hop / elektronika z gitarą"],
    ["NA ŻYWO", "Maschine+, syntezatory, gitara"],
  ] as Array<[string, string]>,
};

/* ── Teledyski ──────────────────────────────────────────────────────────── */

export type Video = {
  title: string;
  year: string;
  note: string;
  /** ID filmu z YouTube (część po „youtu.be/”). Puste = karta „WKRÓTCE”. */
  youtubeId: string;
  /** Lokalna miniatura: zero zapytań do YouTube, dopóki ktoś nie kliknie. */
  thumb: string;
  badge?: string;
};

export const videos: Video[] = [
  // Od najnowszego: Inaczej miałoby być → Od Dvpy Strony → Do trumny gwóźdź (najstarszy)
  {
    title: "Inaczej miałoby być",
    year: "2026", // TODO: sprawdź rok wydania
    note: "Wydane na kanale Smoky Space.", // TODO: krótki opis klipu
    youtubeId: "dntmfiujPzQ",
    thumb: "./assets/covers/inaczej-mialoby-byc.webp",
    badge: "NOWOŚĆ!",
  },
  {
    title: "Od Dvpy Strony (Real Edit)",
    year: "2026",
    note: "Nagrane na zajawce w poznańskim Filtrze. Schody, fiolet, kosmita i gramofon na taśmie VHS.",
    youtubeId: "iKZE9LLxcjs",
    thumb: "./assets/covers/od-dvpy-strony.webp",
  },
  {
    title: "Do trumny gwóźdź",
    year: "2026",
    note: "Klip-gra w stylu Atari. Kosmiczne małpy, płonące palmy i boss SPACE BABOON.",
    youtubeId: "ftIdOCm155I",
    thumb: "./assets/covers/do-trumny-gwozdz.webp",
  },
  // Nowy klip: dopisz obiekt NA POCZĄTKU listy i przenieś do niego badge "NOWOŚĆ!".
];

/* ── Koncerty ───────────────────────────────────────────────────────────── */

export type Gig = {
  date: string;
  city: string;
  venue: string;
  status: "BILETY" | "WKRÓTCE" | "WYPRZEDANE" | "ZAGRANE" | "ZGŁOSZENIE";
  /** Link do biletów / wydarzenia (opcjonalny). */
  url?: string;
};

// TODO: podmień na prawdziwe daty. Statusy: BILETY, WKRÓTCE, WYPRZEDANE, ZAGRANE, ZGŁOSZENIE.
export const gigs: Gig[] = [
  { date: "TBA", city: "Poznań", venue: "Klub Filter", status: "WKRÓTCE" },
  { date: "2027", city: "Poznań", venue: "My Name Is Poznań", status: "ZGŁOSZENIE" },
];

export const booking = {
  heading: "BOOKING",
  text: "Koncerty, festiwale, wywiady i współprace. Odpisujemy zwykle w ciągu 48 godzin.",
  email: "kontakt@oddstrony.pl",
  phone: "", // opcjonalnie, np. "+48 600 000 000"; puste = ukryte
  /** Materiały dla organizatora (rider, zdjęcia, logo). Puste = ukryte. */
  presskitUrl: "", // TODO: link do folderu z EPK (np. Dysk Google)
};

/* ── Social media ───────────────────────────────────────────────────────── */

export type Social = {
  name: string;
  handle: string;
  url: string;
  /** Kolor przycisku w stylu Web 1.0. */
  color: string;
  icon: "youtube" | "spotify" | "instagram" | "tiktok";
};

/** Grupy przycisków w sekcji SOCIAL (nagłówek + opcjonalny podpis). */
export const socialGroups: Array<{ title: string; note?: string; logo?: string; links: Social[] }> = [
  {
    title: "SMOKY SPACE",
    note: "Kanał na YouTube, na którym wydajemy numery.",
    links: [
      { name: "YouTube", handle: "Smoky Space", url: "https://www.youtube.com/channel/UCl2YU76oUTJyl_gqbU8k3Cg", color: "#ff2b3c", icon: "youtube" },
    ],
  },
  {
    title: "PALE DREAD",
    links: [
      { name: "Instagram", handle: "@paledread", url: "https://www.instagram.com/paledread", color: "#ff2e88", icon: "instagram" },
      { name: "YouTube", handle: "@paledread9119", url: "https://www.youtube.com/@paledread9119", color: "#ff5a3c", icon: "youtube" },
    ],
  },
  {
    title: "DEZZI",
    links: [
      { name: "Instagram", handle: "@dezzi.adventures", url: "https://www.instagram.com/dezzi.adventures", color: "#4de8ff", icon: "instagram" },
      { name: "YouTube", handle: "@dezzi.adventures", url: "https://www.youtube.com/@dezzi.adventures", color: "#37f06a", icon: "youtube" },
    ],
  },
  {
    title: "LEOBORO",
    note: "Nasz kamerzysta i video operator. Kręci i montuje nasze klipy.",
    logo: "./assets/logos/boro.webp",
    links: [
      { name: "Instagram", handle: "@boroedit", url: "https://www.instagram.com/boroedit", color: "#c0c0c0", icon: "instagram" },
      { name: "YouTube", handle: "@boro_edit", url: "https://www.youtube.com/@boro_edit", color: "#d8b4ff", icon: "youtube" },
    ],
  },
];

/* ── Dane właściciela strony (do regulaminu i polityki prywatności) ─────── */

// Strona prowadzona prywatnie (bez firmy). Zmiana osoby = zmiana pola `name`.
export const owner = {
  name: "Mateusz Ławiak",
  email: "kontakt@oddstrony.pl",
  hosting: "Vercel Inc. (USA)",
  domain: "www.oddstrony.pl",
  updated: "06.12.2026",
};

/* ── Dokumenty prawne ───────────────────────────────────────────────────── */

export type LegalDoc = {
  title: string;
  sections: Array<{ heading: string; body: string[] }>;
};

const o = owner;

export const privacyPolicy: LegalDoc = {
  title: "Polityka Prywatności",
  sections: [
    {
      heading: "1. Kto odpowiada za Twoje dane",
      body: [
        `Administratorem danych jest ${o.name}, który prowadzi stronę ${o.domain} prywatnie, w imieniu duetu PALE DREAD x DEZZI. Kontakt: ${o.email}.`,
      ],
    },
    {
      heading: "2. Jakie dane i po co",
      body: [
        "Strona nie ma formularzy, kont ani newslettera. Twoje dane dostajemy tylko wtedy, gdy sam do nas napiszesz. Używamy ich, żeby odpowiedzieć i dogadać koncert albo współpracę (art. 6 ust. 1 lit. b i f RODO). Korespondencję trzymamy tak długo, jak trwa rozmowa lub współpraca.",
        `Hosting strony zapewnia ${o.hosting}. Jego serwery zapisują techniczne logi połączeń (adres IP, czas, rodzaj przeglądarki), żeby strona działała bezpiecznie. Dane mogą trafiać poza Europejski Obszar Gospodarczy na zasadach opisanych w polityce prywatności Vercel.`,
      ],
    },
    {
      heading: "3. Pamięć przeglądarki zamiast ciasteczek",
      body: [
        "Nie używamy cookies do analityki ani reklam. W pamięci Twojej przeglądarki (localStorage) zapisujemy tylko ustawienia CRT i AUDIO oraz Twój rekord w grze. Te informacje zostają na Twoim urządzeniu. Usuniesz je, czyszcząc dane witryny w przeglądarce.",
      ],
    },
    {
      heading: "4. YouTube i linki",
      body: [
        "Klipy ładują się dopiero po kliknięciu miniatury, w trybie rozszerzonej prywatności (youtube-nocookie.com). Od tej chwili dane przetwarza Google na własnych zasadach. Przyciski YouTube i Instagram to zwykłe linki do tych serwisów.",
      ],
    },
    {
      heading: "5. Twoje prawa",
      body: [
        `Możesz zażądać dostępu do swoich danych, ich poprawienia lub usunięcia, ograniczenia przetwarzania, a także wnieść sprzeciw. Wystarczy mail na ${o.email}. Przysługuje Ci też skarga do Prezesa UODO (ul. Stawki 2, 00-193 Warszawa).`,
        `Ostatnia aktualizacja: ${o.updated}.`,
      ],
    },
  ],
};

export const terms: LegalDoc = {
  title: "Regulamin",
  sections: [
    {
      heading: "§1. Kto prowadzi stronę",
      body: [`Stronę ${o.domain} prowadzi prywatnie ${o.name} w imieniu duetu PALE DREAD x DEZZI. Kontakt: ${o.email}.`],
    },
    {
      heading: "§2. Co tu znajdziesz",
      body: [
        "Za darmo i bez zakładania konta możesz poczytać o duecie, obejrzeć klipy, sprawdzić koncerty i zagrać w grę „Do trumny gwóźdź”. Wystarczy aktualna przeglądarka z włączonym JavaScriptem.",
        "Gra ma migające efekty i wstrząsy obrazu. Jeśli źle znosisz błyski, wyłącz efekt CRT albo nie uruchamiaj gry.",
      ],
    },
    {
      heading: "§3. Prawa autorskie",
      body: [
        "Muzyka, klipy, grafiki, postacie z gry, zdjęcia i teksty należą do artystów i ich współpracowników. Do użytku prywatnego korzystaj śmiało. Na publikację i użycie komercyjne potrzebujesz naszej zgody.",
        "Organizatorzy i media mogą używać zdjęć i opisu z sekcji BIO do zapowiedzi koncertów, z podaniem nazwy PALE DREAD x DEZZI.",
      ],
    },
    {
      heading: "§4. Kontakt i zgłoszenia",
      body: [
        `Jeśli coś nie działa, napisz na ${o.email}. Odpowiemy w ciągu 14 dni. Dane osobowe przetwarzamy zgodnie z Polityką Prywatności.`,
        `Regulamin obowiązuje od ${o.updated}.`,
      ],
    },
  ],
};
