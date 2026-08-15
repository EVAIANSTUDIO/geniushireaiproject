/* 90-report.js — arketip, boyut anlatısı, rol yakınlığı.
   ADAY RAPORU KURALLARI (ROADMAP "Ürün kararları"):
   - Yalnızca pozitif. Zayıf yan yazılmaz.
   - Sayı/yüzdelik gösterilmez (kurum tarafı ayrı).
   - Uzak roller söylenmez; uyuşmazlık "şunu da düşünebilirsin" dilinde.
   - Kişi etiketlenmez, davranış anlatılır. */

GH.Report = {};

/* ---------- 30 arketip: en yüksek iki boyutun sıralı çifti ---------- */
GH.Report.ARCHETYPES = {
  HE: ['Sakin Vicdan', 'Quiet Conscience'],
  HX: ['Açık Sözlü', 'Plain Speaker'],
  HA: ['Dürüst Uzlaştırıcı', 'Honest Peacemaker'],
  HC: ['Sağlam Emanetçi', 'Steady Custodian'],
  HO: ['Meraklı Dürüst', 'Curious Straightshooter'],
  EH: ['Duyarlı Vicdan', 'Sensitive Conscience'],
  EX: ['İçten Yakınlaşan', 'Warm Connector'],
  EA: ['Şefkatli Destek', 'Caring Support'],
  EC: ['Tedbirli Bekçi', 'Careful Guardian'],
  EO: ['Hassas Kâşif', 'Tender Explorer'],
  XH: ['Şeffaf Sözcü', 'Transparent Voice'],
  XE: ['Sıcak Varlık', 'Warm Presence'],
  XA: ['Ortamı Kuran', 'Room Builder'],
  XC: ['Sürükleyici Yürütücü', 'Driving Organizer'],
  XO: ['Kıvılcım', 'The Spark'],
  AH: ['Adil Arabulucu', 'Fair Mediator'],
  AE: ['Anlayışlı Yoldaş', 'Understanding Companion'],
  AX: ['Bağ Kuran', 'Bridge Builder'],
  AC: ['Sabırlı Tamamlayıcı', 'Patient Finisher'],
  AO: ['Açık Uzlaştırıcı', 'Open Mediator'],
  CH: ['Titiz Emanetçi', 'Meticulous Custodian'],
  CE: ['Dikkatli Gözcü', 'Watchful Checker'],
  CX: ['Düzenli Sürükleyici', 'Organized Driver'],
  CA: ['İstikrarlı Takım Oyuncusu', 'Steady Teammate'],
  CO: ['Sistematik Kâşif', 'Systematic Explorer'],
  OH: ['Dürüst Yenilikçi', 'Honest Innovator'],
  OE: ['Sezgisel Kâşif', 'Intuitive Explorer'],
  OX: ['Fikir Yayıcı', 'Idea Spreader'],
  OA: ['Uyumlu Yenilikçi', 'Adaptive Innovator'],
  OC: ['Tasarımcı Zihin', 'Designing Mind']
};

/* ---------- boyut anlatısı: iki ucun da pozitif karşılığı var ---------- */
GH.Report.DIM_TEXT = {
  H: {
    hi: ['Kayıt tutarken kimsenin bakmadığı anlarda da aynı davrandın.',
         'You behaved the same way even when no one was watching.'],
    lo: ['Fırsat doğduğunda kendi payını savunmakta tereddüt etmedin.',
         'When an opening appeared, you did not hesitate to claim your share.']
  },
  E: {
    hi: ['Uyarı işaretlerini erken fark ettin ve ona göre yön değiştirdin.',
         'You picked up warning signs early and adjusted your course.'],
    lo: ['Baskı yükselirken kararların sarsılmadan devam etti.',
         'Your decisions held steady as the pressure rose.']
  },
  X: {
    hi: ['Kalabalığın içine girmeyi ve ortamda görünür olmayı seçtin.',
         'You chose to step into the crowd and be visible in the room.'],
    lo: ['Sakin köşeleri seçtin ve orada odağını korudun.',
         'You chose the quiet corners and kept your focus there.']
  },
  A: {
    hi: ['Karşı taraf haksız davrandığında bile kapıyı açık bıraktın.',
         'Even when the other side was unfair, you left the door open.']
    , lo: ['Haksızlık gördüğünde sınırını net biçimde çizdin.',
         'When you saw unfairness, you drew a clear line.']
  },
  C: {
    hi: ['İşi hızlandırmak yerine doğrulamayı seçtin; sonuç tutarlı çıktı.',
         'You chose to verify rather than rush, and the result held together.'],
    lo: ['Tıkanmayı beklemeden karar verdin ve akışı sürdürdün.',
         'You decided without waiting for a bottleneck and kept things moving.']
  },
  O: {
    hi: ['Bilmediğin tarafı açmayı, bilineni tekrar etmeye tercih ettin.',
         'You preferred opening the unknown over repeating the known.'],
    lo: ['İşleyen yöntemde kaldın ve dağılmadan ilerledin.',
         'You stayed with what works and advanced without scattering.']
  }
};

/* ---------- 14 rol ailesi (ROADMAP sözlüğü ile birebir) ---------- */
GH.Report.ROLES = [
  { id: 'dev',       tr: 'Yazılım & Geliştirme',        en: 'Software & Engineering',        p: { C: 72, O: 70, X: 42, E: 45, A: 52, H: 58 } },
  { id: 'infra',     tr: 'Sistem & Altyapı',            en: 'IT & Infrastructure',           p: { C: 82, O: 45, X: 35, E: 60, A: 50, H: 62 } },
  { id: 'data',      tr: 'Veri & Analiz',               en: 'Data & Analytics',              p: { C: 78, O: 68, X: 36, E: 50, A: 50, H: 62 } },
  { id: 'product',   tr: 'Ürün & Proje Yönetimi',       en: 'Product & Project Management',  p: { C: 74, O: 58, X: 68, E: 45, A: 60, H: 58 } },
  { id: 'design',    tr: 'Tasarım & Yaratıcı İşler',    en: 'Design & Creative',             p: { C: 55, O: 84, X: 52, E: 55, A: 55, H: 55 } },
  { id: 'sales',     tr: 'Satış & İş Geliştirme',       en: 'Sales & Business Development',  p: { C: 58, O: 58, X: 84, E: 30, A: 50, H: 48 } },
  { id: 'marketing', tr: 'Pazarlama & İletişim',        en: 'Marketing & Communications',    p: { C: 58, O: 74, X: 74, E: 45, A: 55, H: 52 } },
  { id: 'support',   tr: 'Müşteri İlişkileri & Destek', en: 'Customer Success & Support',    p: { C: 62, O: 48, X: 62, E: 60, A: 80, H: 65 } },
  { id: 'finance',   tr: 'Finans & Muhasebe',           en: 'Finance & Accounting',          p: { C: 84, O: 38, X: 40, E: 52, A: 52, H: 82 } },
  { id: 'people',    tr: 'İnsan Kaynakları',            en: 'People & HR',                   p: { C: 62, O: 56, X: 70, E: 58, A: 76, H: 72 } },
  { id: 'ops',       tr: 'Operasyon & Tedarik Zinciri', en: 'Operations & Supply Chain',     p: { C: 80, O: 42, X: 52, E: 48, A: 58, H: 62 } },
  { id: 'legal',     tr: 'Hukuk & Uyum',                en: 'Legal & Compliance',            p: { C: 82, O: 44, X: 45, E: 50, A: 42, H: 84 } },
  { id: 'quality',   tr: 'Kalite & Süreç',              en: 'Quality & Process',             p: { C: 86, O: 46, X: 40, E: 58, A: 55, H: 70 } },
  { id: 'training',  tr: 'Eğitim & Danışmanlık',        en: 'Training & Consulting',         p: { C: 62, O: 70, X: 72, E: 50, A: 70, H: 62 } }
];

/* Yakınlık: boyut uzaklığının tersi. 0-1. */
GH.Report.affinity = function (dims, role) {
  let sum = 0, n = 0;
  for (const d of GH.DIMS) {
    const target = role.p[d];
    if (target === undefined) continue;
    sum += Math.abs(dims[d] - target);
    n++;
  }
  if (!n) return 0.5;
  return GH.round3(GH.clamp01(1 - (sum / n) / 55));
};

GH.Report.roleRanking = function (dims) {
  return GH.Report.ROLES
    .map(r => ({ id: r.id, tr: r.tr, en: r.en, score: GH.Report.affinity(dims, r) }))
    .sort((a, b) => b.score - a.score);
};

/* Halka açık rapor kodu — giriş anahtarı DEĞİLDİR (B4).
   Yalnızca "bu rapor gerçek mi" doğrulaması için. */
GH.Report.code = function (seed) {
  const alph = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let x = (seed || Date.now()) >>> 0, out = '';
  for (let i = 0; i < 8; i++) { out += alph[x % alph.length]; x = (x * 1103515245 + 12345) >>> 0; }
  return out.slice(0, 4) + '-' + out.slice(4);
};

/* ---------- raporu kur ---------- */
GH.Report.build = function (metrics, profile) {
  const sc = GH.Hexaco.score(metrics);
  const pair = GH.Hexaco.topPair(sc.dims);
  const key = pair[0] + pair[1];
  const L = GH.I18N.lang === 'en' ? 1 : 0;
  const arch = GH.Report.ARCHETYPES[key] || ['Kendine Özgü', 'One of a Kind'];

  // en belirgin üç boyut: 50'den en çok sapanlar, iki uç da pozitif anlatılır
  const spread = GH.DIMS.slice().sort((a, b) =>
    Math.abs(sc.dims[b] - 50) - Math.abs(sc.dims[a] - 50));
  const strengths = spread.slice(0, 3).map(d => {
    const t = GH.Report.DIM_TEXT[d];
    return sc.dims[d] >= 50 ? t.hi[L] : t.lo[L];
  });

  const ranking = GH.Report.roleRanking(sc.dims);
  const near = ranking.slice(0, 3);

  // adayın seçtiği alanlar dışında kalan yakın rol -> "şunu da düşünebilirsin"
  const wanted = (profile && profile.roles) || [];
  const also = ranking.filter(r => wanted.indexOf(r.id) < 0).slice(0, 1);

  const tut = GH.Hexaco.tutarlilik(metrics);

  return {
    engineVersion: sc.engineVersion,
    archetypeKey: key,
    archetype: arch[L],
    dims: sc.dims,
    confidence: sc.confidence,
    low: sc.low || tut.dusukBoyutlar.length > 0,
    strengths: strengths,
    near: near,
    also: (wanted.length ? also : []),
    tutarlilik: tut,
    /* M10: kaynakları uyuşmayan boyut sayısı. Aday raporu boyut ADI vermez
       (M11), bu yüzden yalnız sayı taşınıyor; metin ondan üretiliyor. */
    tutarsizSayisi: tut.dusukBoyutlar.length,
    consistency: tut,
    code: GH.Report.code((GH.Session.startedAt || Date.now()) & 0xffffffff)
  };
};
