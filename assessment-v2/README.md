# GH AI V2.0 — Playable little worlds v0.5

## M12 UX çalışması (klinik ilk görüş sonrasında)

`node build.js && node server.js` ardından
`http://127.0.0.1:8787/pilot/study.html` açılır.
Burası üç oyunluk *kontrollü* kullanılabilirlik denemesidir:
altı olası sıra, 18+ ve gönüllülük kontrolü, oyun sonrası üç kısa
1–5 sorusu, yardımsız ilk hamle, ipucu ve tamamlanamama bilgisi.
Çalışma, sekme dışına otomatik veri yollamaz; katılımcı
sonuç dosyasını ancak isteyerek indirir. Veri takma adlı olabilir.

`study-analysis.js` yalnız sunucu tarafında (dağıtım dışı)
özetleyici yerel araçtır: `node ops/analyze-ux.mjs /private/ux/*.json`.
İlk psikolog onayının kapsamı yazılı teyide muhtaçtır;
kullanılabilirlik sonuçları psikometrik geçerlilik değildir.
Veri toplama öncesi kurum-özel aydınlatma ve hukuki koşullar
tamamlanmalıdır. [Protokol](../docs/m12-insan-pilot-protokolu.md).

## MVP3 ayrı ürün ön izlemesi — Kasım 2026

Tam altı yeni oynanabilir oyun burada korunur. Ana GeniusHire build'i
yalnızca **Paket Merkezi, Birlik Atölyesi ve Keşif Serası** oyunlarını
`dist/pilot/pilot.html` altında üçlü bir aday pilotuna sunar.
`pilot.html`, `pilot.js`, `pilot-model.js` tamamen ayrı giriş ve
olgu gözlemi modülleridir; eski kişilik motoruna bağlanmaz.

`node build.js && node server.js` ardından
`http://127.0.0.1:8787/pilot/pilot.html` açılır.
İletişim/veri hesabı gerektirmez. Oturumda sadece üç oyunluk
tamamlanma bilgisi geçici olarak tutulur; detaylı oyun olayları
otomatik ağ üzerinden gönderilmez, ancak elle dosya indirme
olanağı vardır. Oyun olayları hiçbir kişilik/HEXACO ölçümüne
dönüştürülmez.

Karar ve araştırma kabul kapısı:
[docs/mvp3-oyun-karari.md](../docs/mvp3-oyun-karari.md).
Otomatik kontrol: `node assessment-v2/test-pilot.mjs`.
`suite.html` hâlâ tam altılı geliştirme prototipidir; kamuya
açık dağıtım yalnız üçlü pilot varlıklarını kopyalar.


Six simple, finite games in a shared nostalgic 2.5D world. The product is a responsive website for desktop, tablet and phone browsers. The current pass replaces questionnaire-like choices with parcel transport, shop orders, parallel toy production, guest seating, route finding and colour mixing.

Run with Node 22+: `node assessment-v2/server.cjs`, then open [localhost:8791](http://127.0.0.1:8791). Windows launcher: `assessment-v2/Baslat.bat`. All six default hub links use the new gameplay. No build/install dependencies.

Each game has a one-sentence goal, illustrated instructions, three chapters, visible progress, factual feedback and a completion. No timeout or loss. Mistakes can be retried. Scene objects and large tool buttons work with mouse or touch; DOM buttons also support keyboard input. Pause freezes gameplay time; hiding the browser tab pauses until resumed.

Checks:
```sh
node assessment-v2/test.mjs
node assessment-v2/test-suite.mjs
node assessment-v2/test-play.mjs
node assessment-v2/test-server.mjs
```

New gameplay records (`gh.play.*`) are separate from older assessment recordings (`gh.v2.*`). New mechanics intentionally produce **no personality or employment score**. They are not silently mapped to the previous HEXACO proxies. Rebuilding assessment opportunities inside the clearer gameplay requires new design and validation.

The previous assessment workshop remains at [assessment.html](http://127.0.0.1:8791/assessment.html); its Control Center is still [index.html](http://127.0.0.1:8791/index.html). Shared AssessmentRun, event buffer, scoring configuration, quality gates and original adapters remain unchanged. Legacy application/signup/report paths remain unchanged.

Files:
- `play-core.js`: factual gameplay state/actions, timers, chapters and exact replay.
- `play-scene.js`, `scene.js`: current public state rendered into the shared Canvas 2D world; no scoring imports.
- `suite.html`, `suite.js`, `play.css`, `suite.css`, `world.css`, `retro.css`: responsive hub, game controls, instructions, progress, neutral audio and animation.
- `assessment.html`, `assessment.js`, `index.html`, `app.js`, `engine.js`, `games.js`, `registry.js`, `config.js`: retained earlier assessment prototype.
- `server.cjs`: loopback-only development server; no external network telemetry.

Candidate order: Control Center → Discovery Lab → The Deal → Team Trouble → Pressure Room → Social Pulse. Original production order remains separate.

Current scope/acceptance, QA and limits: [WORK-04.md](./WORK-04.md). Earlier mechanics/measurement discussion: [WORK-02.md](./WORK-02.md). Earlier visual pass: [WORK-03.md](./WORK-03.md). Gameplay screenshot: `play-preview.jpg`.

This is a playable design prototype. No backend, accounts, employer tooling, cross-game personality aggregation or production deployment. Human first-time-player tests and actual device tests are still needed. No uncontrolled feature creep.
