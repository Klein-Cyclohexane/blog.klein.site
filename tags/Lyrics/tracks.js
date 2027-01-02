// Public playlist snapshots in NetEase order. Shared songs keep the same excerpt.
const nebo = {
  songId: "1914043954", title: "Небо", artist: "SadSvit", duration: "03:39",
  album: "Небо", alias: "天空",
  image: "https://p1.music.126.net/E5Ek-bZTnsHD-BZndTjmWw==/109951168567998599.jpg",
  excerpt: "Я вже пішов\nНе шукай мене марно\nПоволі звикаєш до неба",
};

const welcomeHome = {
  songId: "34078178", title: "Welcome Home", artist: "Radical Face", duration: "04:47",
  excerpt: "Ships are launching from my chest\nSome have names but most do not\nIf you find one, please let me know what piece I've lost",
  album: "The Blacklist (Music from the Television Series)",
  image: "https://p1.music.126.net/CyTfQy81NMGUo4hav-GlXQ==/109951165972638185.jpg",
};

const firstSnow = {
  songId: "1488444137", title: "Первый снег", artist: "Перемотка", duration: "02:59",
  album: "Начало прекрасной дружбы", alias: "初雪",
  excerpt: "Выдох,вдох\nВ небе застывает кровь.",
  image: "https://p1.music.126.net/uQwTNeFjZJoXV1wqwlcJpw==/109951165402240127.jpg",
};

const sun = {
  songId: "1848750440", title: "Солнце", artist: "Перемотка", duration: "02:45",
  album: "Солнце", alias: "太阳",
  excerpt: "Одинокое солнце горит.\nЖдёт луну уже тысячи лет.\nНо восходит она в темноте,\nЛишь покуда рассеется свет.",
  image: "https://p1.music.126.net/MLldXDr7Zw8t-2KPogY0KA==/109951166041850174.jpg",
};

const runningStart = {
  songId: "1861255246", title: "Разбег", artist: "Индустрия", duration: "03:01",
  album: "Индустрия", alias: "起飞",
  excerpt: "Мы вновь берем разбег\nТеряясь в облаках\nЯ снова вижу свет\nРасстают холода\nИ вновь скажу привет",
  image: "https://p2.music.126.net/OijbNbLm_78vJK3t8U6efw==/109951169385908771.jpg",
};

const year2026 = {
  id: "2026",
  title: "2026",
  playlistId: "18773284826",
  tracks: [
    {
      songId: "3460699381", title: "v 0 y a g e r", artist: "STARSET", duration: "04:46",
      album: "v 0 y a g e r", alias: "Voyager",
      excerpt: "Lonely voyager\nOpen up for me\nI'll be your passenger\nI'll be everything you need",
      image: "https://p2.music.126.net/ZIu-frHWx3bx-ZoVfJVDkw==/109951174275237972.jpg",
    },
    nebo,
    {
      songId: "2680839254", title: "To the Wilder", artist: "Woodkid", duration: "04:39",
      excerpt: "You will never leave a trace where you walk\nIf the only path you take’s the one you’re told\nSo walk away, I’ll find you\nSo far away, I’ll reach you\nTo the wilder, to the wilder, to the wilder you",
      album: 'To the Wilder (from "DEATH STRANDING 2 : ON THE BEACH" Soundtrack)',
      image: "https://p1.music.126.net/I-mnT__nNc1vQox_VK1sFw==/109951170538687152.jpg",
    },
    {
      songId: "2711292897", title: "Any Love of Any Kind (Choir Version)", artist: "Woodkid", duration: "04:09",
      excerpt: "Take every chance of joy that you can find\nAny love of any kind\nGo catch the light and shine it all around\nIt's all we have to survive this world",
      album: "WOODKID FOR DEATH STRANDING 2: ON THE BEACH",
      image: "https://p1.music.126.net/Rds6ItVPpaqlWSnk2x8hAg==/109951171248201097.jpg",
    },
    {
      songId: "2131237629", title: "Something I Could Never Be", artist: "Tony Ann / WRABEL", duration: "03:43",
      excerpt: "Does anybody have it all? Can anybody set me free?\nWhen the midnight falls, I turn myself on me\nIt hits me like a drop of ink, clouding everything I see",
      album: "Something I Could Never Be", alias: "那些我永远不能成为的人",
      image: "https://p2.music.126.net/Mr_9yGnx4LltNaTUm3JrMw==/109951169376932778.jpg",
    },
    {
      songId: "2140575685", title: "Promise", artist: "HAEVN", duration: "04:15",
      excerpt: "God knows where I've been\nGray clouds come for me",
      album: "Promise",
      image: "https://p2.music.126.net/YQLdNcfx9PLEJhaTSHn0pQ==/109951169452728130.jpg",
    },
    {
      songId: "1487231706", title: "The Fault Lines", artist: "David O’Dowda", duration: "02:57",
      excerpt: "I keep my eyes out\nAnd I'm watching the world with my feet",
      album: "Velvet Ears: The Fault Lines",
      image: "https://p1.music.126.net/cJFC_WS2Re1TbpHYnvtukQ==/109951169830926952.jpg",
    },
    welcomeHome,
    {
      songId: "2711291901", title: "Minus Sixty One", artist: "Woodkid", duration: "05:15",
      excerpt: "But I still won't sleep at night\nWhat is it that I've become?",
      album: "WOODKID FOR DEATH STRANDING 2: ON THE BEACH",
      image: "https://p2.music.126.net/Rds6ItVPpaqlWSnk2x8hAg==/109951171248201097.jpg",
    },
    firstSnow,
  ],
};

const year2025 = {
  id: "2025",
  title: "2025",
  playlistId: "17605302499",
  tracks: [
    { ...nebo, id: "Небо" }, // Preserve the original archive URL.
    firstSnow,
    {
      songId: "2640351790", title: "Море", artist: "SadSvit", duration: "02:55",
      album: "Цвіт магнолії", alias: "海",
      excerpt: "Все забере тихе море，\nЛиш дай йому свої думи，\nЩо принесе синє поле，\nДолю вітру твої руки，",
      image: "https://p2.music.126.net/wRJu4pBClM2CleI_mRmAeQ==/109951170078931111.jpg",
    },
    sun,
    runningStart,
    {
      songId: "2694779693", title: "Eclipse", artist: "Aimer", duration: "03:55",
      album: "Eclipse", alias: "明日方舟",
      excerpt: "いつか秘めた 願い集め\n途絶えた夢を 繋いでいて",
      image: "https://p2.music.126.net/LzdztLs3PtT9eBNvGSxMgQ==/109951170722800676.jpg",
    },
    {
      songId: "2745637332", title: "DYSTOPIA", artist: "STARSET", duration: "04:37",
      album: "SILOS",
      excerpt: "Are we lost in the night\nIn a world lit just by gaslight?",
      image: "https://p1.music.126.net/M1sQRWfdA82Dd1NfTBU2_A==/109951172006066971.jpg",
    },
    {
      songId: "1826307410", title: "Tout l'univers", artist: "Gjon's Tears", duration: "03:03",
      album: "Tout l'univers", alias: "宇宙",
      excerpt: "Tout l'univers\nNos deux cœurs sous la terre",
      image: "https://p2.music.126.net/V_FGulGhYhSUFbZ0QBnwPw==/109951167935874715.jpg",
    },
    welcomeHome,
    {
      songId: "2636572345", title: "Ensemble (feat. Charlotte Cardin)", artist: "Aliocha Schneider / Charlotte Cardin", duration: "02:52",
      album: "Ensemble (feat. Charlotte Cardin)", alias: "相守",
      excerpt: "Qu'est-ce que ça veut dire d'être ensemble\nSi on n'est pas ensemble?",
      image: "https://p1.music.126.net/xil7tiR1JBUllD9nVqAncQ==/109951170044855607.jpg",
    },
  ],
};

const year2024 = {
  id: "2024",
  title: "2024",
  playlistId: "13051669535",
  tracks: [
    nebo,
    {
      songId: "4151567", title: "Берёзы", artist: "Lube", duration: "03:03",
      album: "Давай за...", alias: "白桦 · Любэ",
      excerpt: "А на сердце опять горячо-горячо,\nИ опять, и опять без ответа.\nА листочек с берёзки упал,\nОн как я, оторвался от веток.",
      image: "https://p1.music.126.net/raXYMMsxE0ccXZ-7DiFdwQ==/109951164922687615.jpg",
    },
    {
      songId: "28770073", title: "Telescope", artist: "STARSET", duration: "05:31",
      album: "Transmissions",
      excerpt: "I will travel the distance in your eyes\nInterstellar light years from you\nSupernova: we'll fuse when we collide\nAwaking in the light of all the stars aligned",
      image: "https://p2.music.126.net/N_uwtB2mmwHQvzLXO3bzdA==/109951166711714910.jpg",
    },
    firstSnow,
    {
      songId: "1352831739", title: "Living in the Shadows", artist: "Matthew Perryman Jones", duration: "03:32",
      album: "Living in the Shadows",
      excerpt: "I will never break the silence\nWhen I look inside\nI don't have to hide",
      image: "https://p2.music.126.net/tBX-eGrA9KXlxiRAMY8r-w==/109951163936822389.jpg",
    },
    {
      songId: "5195551", title: "Грузинская песня", artist: "Песни нашего века", duration: "02:44",
      album: "Песни Булата Окуджавы", alias: "格鲁吉亚乐曲",
      excerpt: "Царь Небесный пошлёт мне прощение за прегрешенья,\nА иначе зачем на земле этой вечной живу.",
      image: "https://p2.music.126.net/iIRcXorJDZxEcdjL3WdgoQ==/690493302287331.jpg",
    },
    {
      songId: "4222871", title: "Dream is Destiny", artist: "No Clear Mind", duration: "05:39",
      album: "Dream is Destiny",
      note: "Instrumental",
      image: "https://p1.music.126.net/96NEDtWrRe_B6c3MkIWnbw==/109951170007813628.jpg",
    },
    runningStart,
    sun,
  ],
};

export const genres = [year2026, year2025, year2024].map(year => ({
  ...year,
  tracks: year.tracks.map(track => ({ id: track.songId, ...track })),
}));
