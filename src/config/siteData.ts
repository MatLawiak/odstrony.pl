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
    "NOWY KLIP „DO TRUMNY GWÓŹDŹ” JUŻ W SIECI",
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
    "Pale Dread X Dezzi to poznański duet z pogranicza muzyki instrumentalnej i elektronicznej, w którym eksperyment bierze górę nad prostymi schematami. Punktem wyjścia do wspólnego grania jest improwizacja. W ich muzyce jest miejsce i na pulsujący acid house z funkowym pazurem, i na psychodeliczny trip-hop przełamany nietypowymi partiami gitar o syntezatorowym vibe’ie. Duet nieustannie miesza gatunki, zamieniając nadmiar pomysłów w unikalną, nieprzewidywalną formę.",
    "Za sterami tego projektu stoją dwie skrajne muzyczne historie. Dezzi swoje doświadczenie szlifował na rave’owych parkietach i scenach, gdzie serwował futurystyczne, rockowe brzmienie. Wraz z kolektywem Smoky Space organizował imprezy w Domu Technika i w Schronie, na których sam też grał sety. Pale Dread wywodzi się ze świata bitew freestyle’owych, lokalnych jam sessions oraz sceny nu-metalowej. Poznali się podczas jednej z imprez freestyle’owych w 3eciej Stronie Baru.",
    "Na scenie nic nie leci z laptopa. Bity i sample duet odpala na żywo z Maschine+, do tego dochodzą syntezatory i gitara.",
    "Klip „Do trumny gwóźdź” to gra w stylu Atari: postacie strzelają w kosmiczne małpy, a w solówce gitarowej walczą z bossem. „Od Dvpy strony” powstało na zajawce w poznańskim Filtrze. Tę miejscówkę polecamy każdemu, kto szuka muzycznych przygód.",
  ],
  facts: [
    ["MIASTO", "Poznań"],
    ["SKŁAD", "Pale Dread, Dezzi"],
    ["GATUNEK", "acid house / trip-hop / elektronika z gitarą"],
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
  {
    title: "Do trumny gwóźdź",
    year: "2026",
    note: "Klip-gra w stylu Atari. Kosmiczne małpy, płonące palmy i boss SPACE BABOON.",
    youtubeId: "iKZE9LLxcjs",
    thumb: "./assets/covers/do-trumny-gwozdz.webp",
    badge: "NOWOŚĆ!",
  },
  {
    title: "Od Dvpy Strony (Real Edit)",
    year: "2026",
    note: "Nagrane na zajawce w poznańskim Filtrze. Schody, fiolet, kosmita i gramofon na taśmie VHS.",
    youtubeId: "ftIdOCm155I",
    thumb: "./assets/covers/od-dvpy-strony.webp",
  },
  {
    title: "Inaczej miałoby być",
    year: "2026", // TODO: sprawdź rok wydania
    note: "Wydane na kanale Smoky Space.", // TODO: krótki opis klipu
    youtubeId: "dntmfiujPzQ",
    thumb: "./assets/covers/inaczej-mialoby-byc.webp",
  },
  // Kolejny klip: skopiuj obiekt powyżej i uzupełnij pola.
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
  { date: "2027", city: "Poznań", venue: "My Name Is Poznań (festiwal)", status: "ZGŁOSZENIE" },
];

export const booking = {
  heading: "BOOKING",
  text: "Koncerty, festiwale, wywiady i współprace. Odpisujemy zwykle w ciągu 48 godzin.",
  email: "booking@[TWOJA-DOMENA].pl", // TODO: docelowy adres bookingowy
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
    note: "Nasz nadworny kamerzysta i video operator. Kręci i montuje nasze klipy.",
    logo: "./assets/logos/boro.webp",
    links: [
      { name: "Instagram", handle: "@boroedit", url: "https://www.instagram.com/boroedit", color: "#c0c0c0", icon: "instagram" },
      { name: "YouTube", handle: "@boro_edit", url: "https://www.youtube.com/@boro_edit", color: "#d8b4ff", icon: "youtube" },
    ],
  },
];

/* ── Dane właściciela strony (do regulaminu i polityki prywatności) ─────── */

// TODO: uzupełnij danymi JDG z CEIDG.
export const owner = {
  name: "[IMIĘ I NAZWISKO]",
  company: "[NAZWA FIRMY JDG]",
  address: "[ULICA I NUMER], [KOD POCZTOWY] [MIASTO]",
  nip: "[NIP]",
  regon: "[REGON]",
  email: "[E-MAIL DO SPRAW DANYCH OSOBOWYCH]",
  hosting: "[NAZWA FIRMY HOSTINGOWEJ, np. Vercel Inc.]",
  domain: "[ADRES STRONY, np. paledreadxdezzi.pl]",
  updated: "[DATA AKTUALIZACJI, np. 05.12.2026]",
};

/* ── Dokumenty prawne (szablony) ────────────────────────────────────────── */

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
        `Administratorem danych jest ${o.name}, prowadzący działalność gospodarczą pod firmą ${o.company}, ${o.address}, NIP ${o.nip}, REGON ${o.regon}.`,
        `W sprawach danych osobowych pisz na: ${o.email}.`,
      ],
    },
    {
      heading: "2. Jakie dane przetwarzamy i po co",
      body: [
        "Strona nie ma formularzy, kont użytkowników ani newslettera. Nie zbieramy imienia, nazwiska ani adresu e-mail, dopóki sam do nas nie napiszesz.",
        "Gdy wyślesz wiadomość na adres bookingowy, przetwarzamy dane z tej wiadomości, żeby odpowiedzieć i ustalić szczegóły współpracy (art. 6 ust. 1 lit. b i f RODO). Trzymamy korespondencję tak długo, jak trwa rozmowa lub współpraca, a potem do upływu okresu przedawnienia roszczeń.",
        `Serwer hostingowy (${o.hosting}) zapisuje techniczne logi połączeń: adres IP, datę i godzinę, rodzaj przeglądarki. Służą one bezpieczeństwu i działaniu strony (art. 6 ust. 1 lit. f RODO) i są usuwane zgodnie z polityką dostawcy.`,
      ],
    },
    {
      heading: "3. Pamięć przeglądarki zamiast ciasteczek",
      body: [
        "Strona nie używa plików cookies do analityki ani reklam. W pamięci Twojej przeglądarki (localStorage) zapisujemy tylko: ustawienie CRT: ON/OFF, ustawienie AUDIO: ON/OFF oraz Twój rekord punktów w grze.",
        "Te informacje nie trafiają do nas ani do nikogo innego. Usuniesz je, czyszcząc dane witryny w ustawieniach przeglądarki.",
      ],
    },
    {
      heading: "4. YouTube i linki zewnętrzne",
      body: [
        "Klipy wyświetlamy w trybie rozszerzonej prywatności (youtube-nocookie.com). Odtwarzacz ładuje się dopiero po kliknięciu miniatury. Od tego momentu dane przetwarza Google Ireland Ltd. na zasadach opisanych w polityce prywatności Google.",
        "Przyciski YouTube i Instagram to zwykłe linki. Po kliknięciu trafiasz na stronę danego serwisu i obowiązują Cię jego zasady.",
      ],
    },
    {
      heading: "5. Twoje prawa",
      body: [
        "Masz prawo dostępu do swoich danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przeniesienia oraz sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie.",
        "Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa).",
        "Nie przekazujemy danych poza Europejski Obszar Gospodarczy, poza przypadkami opisanymi w polityce dostawcy hostingu lub Google. Nie profilujemy i nie podejmujemy zautomatyzowanych decyzji.",
      ],
    },
    {
      heading: "6. Zmiany",
      body: [`Ostatnia aktualizacja: ${o.updated}. O istotnych zmianach poinformujemy na tej stronie.`],
    },
  ],
};

export const terms: LegalDoc = {
  title: "Regulamin",
  sections: [
    {
      heading: "§1. Usługodawca",
      body: [
        `Stronę ${o.domain} prowadzi ${o.name}, ${o.company}, ${o.address}, NIP ${o.nip}, REGON ${o.regon}, e-mail: ${o.email}.`,
        "Regulamin wydajemy na podstawie art. 8 ustawy z 18 lipca 2002 r. o świadczeniu usług drogą elektroniczną.",
      ],
    },
    {
      heading: "§2. Co oferuje strona",
      body: [
        "Bezpłatnie i bez zakładania konta możesz: przeglądać informacje o duecie, oglądać teledyski, sprawdzać daty koncertów, kopiować adres bookingowy i grać w przeglądarkową grę „Do trumny gwóźdź”.",
        "Umowa o korzystanie ze strony zawiera się w chwili jej otwarcia i kończy, gdy ją zamkniesz.",
      ],
    },
    {
      heading: "§3. Wymagania techniczne",
      body: [
        "Wystarczy aktualna przeglądarka (Chrome, Firefox, Safari, Edge) z włączonym JavaScriptem. Gra działa na komputerze i na telefonie. Dźwięk włączysz przełącznikiem AUDIO.",
        "Gra zawiera migające efekty świetlne i wstrząsy obrazu. Jeśli jesteś wrażliwy na błyski, wyłącz efekt CRT albo nie uruchamiaj gry.",
      ],
    },
    {
      heading: "§4. Prawa autorskie",
      body: [
        "Muzyka, teledyski, grafiki, postacie z gry, zdjęcia i teksty należą do usługodawcy lub artystów. Możesz z nich korzystać tylko na własny użytek. Kopiowanie, publikowanie i wykorzystanie komercyjne wymaga naszej zgody.",
        "Media i organizatorzy mogą używać zdjęć i opisu z sekcji BIO do zapowiedzi koncertów, z podaniem nazwy PALE DREAD x DEZZI.",
      ],
    },
    {
      heading: "§5. Reklamacje",
      body: [
        `Jeśli coś nie działa, napisz na ${o.email}. Opisz problem i podaj przeglądarkę. Odpowiemy w ciągu 14 dni.`,
      ],
    },
    {
      heading: "§6. Postanowienia końcowe",
      body: [
        "Dane osobowe przetwarzamy zgodnie z Polityką Prywatności. W sprawach nieuregulowanych stosuje się prawo polskie.",
        `Regulamin obowiązuje od ${o.updated}. Zmiany ogłaszamy na tej stronie.`,
      ],
    },
  ],
};
