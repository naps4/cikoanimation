---
name: storytelling-animator
description: Membuat video animasi storytelling vertikal (9:16) bergaya whiteboard/notebook motion-graphics (seperti Reels/TikTok explainer modern dengan maskot chibi, typewriter captions, UI/terminal cards, dan pan horizontal) dari ide/naskah hingga render MP4 siap upload menggunakan Remotion, AI Voiceover, dan SFX. Gunakan skill ini saat user meminta pembuatan video animasi storytelling, explainer Shorts/Reels/TikTok, atau otomatisasi produksi video animasi.
---

# Storytelling Animator Pipeline (Whiteboard & Mascot Motion-Graphics)

Skill ini mengotomatiskan pembuatan video animasi storytelling vertikal (9:16) bergaya *developer notebook / whiteboard motion-graphics*:
- **Persistent macOS TopBar** (`••• < > 📁 Judul Video | @handle`) yang tetap menempel di atas.
- **Latar Kertas & Pastel Variatif:** `paper_dot` (krem hangat + titik), `paper_grid` (kotak buku catatan), `sage` (hijau sage), `dark` (hitam pekat), serta 5 tema pastel kalem: `pastel_blue`, `pastel_peach`, `pastel_lavender`, `pastel_mint`, dan `pastel_sand`. (Garis putus-putus maskot otomatis berwarna **putih** di latar `dark` & `sage` agar tetap kontras).
- **Typewriter + 2-Layer Kinetic Emphasis (Atas & Bawah):** Teks monospace mengetik real-time (`▊`) di baris atas sebagai konteks + **1–2 kata kunci besar & kontras** di baris bawah (`captionPosition: "top" | "middle" | "bottom"`), dengan 5 gaya penekanan khusus (*sage pill*, *outlined sticker*, *marker highlight*, *selection box*, *underline brush*).
- **Animasi Kontekstual Selektif (`AnimatedProp`):** Gunakan **maksimal 1–2 prop animasi** di ruang kosong **hanya ketika benar-benar relevan dengan konteks narasi scene** (jangan menumpuk terlalu banyak agar layar tetap bersih dan fokus; jika kartu + maskot sudah cukup padat, tidak perlu menambah prop). Pilihan animasi: `stars_moon`, `rocket`, `space_shuttle`, `satellite`, `computer`, `cyberpunk_robot`, `gadgets`, `radio_wave`, `radar_dish`, `lightbulb`, `chart_up`, dll.
- **Showcase UI Cards:** `comment_hook` (kartu komentar viral), `terminal` (jendela terminal gelap dengan animasi ketik), `doc_card` (kartu dokumen berborder tegas + pill melayang), `checklist` (daftar centang/coret), dan `stat_card` (angka statistik hitung naik).
- **Maskot Default (`pixel_cat`) + Lip-Sync & Smooth Glide:** Kucing pixel-art berkacamata hitam (`scale: 0.78–0.88` pada scene isi agar ruang kolase lega) yang mulutnya bergerak otomatis mengikuti *word-level timestamps* & `audio_levels.json`, **meluncur mulus antar-posisi antar-scene** (`prevX/prevY`), dilengkapi **garis putus-putus (`•••o`)** yang menunjuk ke kartu aktif.

---

## Tahap 1: Penulisan Naskah & Storyboard JSON

1. **Gaya Naskah & Voiceover (Wajib Bahasa Lisan / Conversational Reels Style):**
   - **Bahasa Lisan Alami:** Tulis seolah-olah sedang mengobrol santai ke kamera/teman. Gunakan kata ganti akrab (`aku`, `kamu`, `kita`) dan partikel lisan (`nih`, `tuh`, `ternyata`, `padahal`, `masalahnya`, `hasilnya?`).
   - **Dilarang Gaya Artikel/Buku:** Hindari kalimat pasif panjang dan kata penghubung formal (`merupakan`, `oleh karena itu`, `selain itu`, `sehingga dapat disimpulkan`).
   - **Istilah & Kalimat Bahasa Inggris:** Biarkan istilah, nama brand, atau kalimat bahasa Inggris ditulis apa adanya (misalnya `SpaceX`, `Starlink`, `Falcon 9`, `Better Than Nothing Beta`) agar diucapkan dengan pelafalan bahasa Inggris yang natural, bukan diterjemahkan atau dieja dengan logat Indonesia.
   - **Kalimat Pendek + Tanda Baca Jelas:** Maksimal **5–9 kata per kalimat**. Selalu pakai koma (`,`), titik (`.`), atau tanda tanya (`?`) di akhir klausa agar jeda napas TTS natural dan *chunking* `TypewriterCaptions` memotong kalimat di tempat yang tepat.
   - **Jembatan Rasa Ingin Tahu:** Setiap perpindahan scene harus memancing kelanjutan (*"Masalahnya..."*, *"Terus gimana?"*, *"Tapi tunggu dulu..."*).
   - **0–3 detik (Hook — Wajib Variatif):** Mulai dengan pertanyaan/komentar netizen (`comment_hook`) atau fakta kontras yang memancing rasa ingin tahu, lalu jawab singkat (`"Ada ✓"`, `"Simak ✓"`). **Gunakan variasi pembuka, transisi masuk cerita, dan penutup CTA yang berbeda di setiap video** agar tidak monoton:
     - **Variasi Pembuka (Hook):**
       - *"Bayangin deh! ..."*
       - *"Pernah kebayang nggak sih? ..."*
       - *"Sadarkah kamu? ..."*
       - *"Coba kita mundur sejenak ke masa lalu."*
       - *"Ada satu hal menarik nih."*
       - *"Ada yang nanya, ...?"* / *"Siapa yang penasaran, ...?"* / *"Kamu pengen tau nggak, ...?"*
     - **Variasi Transisi Masuk Cerita:**
       - *"Yuk, kita bedah ceritanya!"*
       - *"Sini, kita telusuri dari awal."*
       - *"Begini perjalanan lengkapnya."*
       - *"Mari kita lihat gimana semuanya berubah."*
       - *"Yuk, kita putar balik waktunya!"*
       - *"Nih, kujelasin ya."*
     - **Variasi Penutup (CTA Komentar):**
       - *"Coba drop opini kamu di bawah ya!"*
       - *"Kamu tim yang mana nih? Kasih tau di bawah!"*
       - *"Menurutmu gimana? Yuk diskusi di kolom komentar!"*
       - *"Spill pandanganmu di bawah dong!"*
       - *"Setuju atau nggak nih? Langsung aja ramein di komentar!"*
   - **Isi (Poin Cepat / Kronologi):** Pecah menjadi scene pendek berdurasi **3–6 detik** per poin. Setiap scene **wajib** memiliki `cards` (minimal 1 UI card/terminal/stat) dan `characters` (maskot di kanan-bawah atau kiri-bawah dengan `leaderTarget` menunjuk ke kartu).
   - **Penutup (Takeaway / Loop):** Rangkum kesimpulan tajam dan ajak diskusi/komentar.
   - **Format Output Naskah untuk Review / Google AI Studio (WAJIB):** Saat user meminta draf naskah/speech terlebih dahulu, SELALU sajikan dalam 2 blok kode siap *copy-paste*:
     1. **`Style Instructions`** (arahan intonasi, tempo, jeda, dan pelafalan istilah Inggris untuk Google AI Studio).
     2. **`Speech Block`** (teks narasi bersih per kalimat/scene tanpa label atau tanda kutip).
   - **Estimasi panjang naskah:**
     - Video **45–60 detik**: ~110–140 kata (`--rate "+18%"`).
     - Video **90 detik**: ~190–220 kata (`--rate "+22%"`).
2. **Tata Letak Safe Zone (1080×1920):**
   - `TopBar`: `y: 165–245` (otomatis, beri jarak lega dari tepi atas).
   - `TypewriterCaptions`: `y: 280–490` di kiri-atas (otomatis, font lebih besar `34–46px`, variasi font `Plus Jakarta Sans` / `JetBrains Mono` / `Playfair Display` / `Montserrat`, muncul **kata-per-kata**).
   - `ShowcaseCard` / `AnimatedProp`: posisikan di tengah (`x: 540`, `y: 780–980`, lebar `820`).
   - `CharacterRig` (Maskot): posisikan di kanan-bawah (`x: 780`, `y: 1360–1420`) atau kiri-bawah (`x: 240`, `y: 1360–1420`), atau di tengah (`x: 540`, `y: 1260`, `scale: 1.25`) saat scene Hook agar margin bawah lebih lega dari tepi layar.
3. Simpan ke `project/storyboard.json`:
   ```json
   {
     "title": "Judul Singkat TopBar",
     "handle": "@TheEngineer",
     "theme": "paper_dot",
     "captionStyle": "typewriter",
     "mascotVariant": "pixel_cat",
     "fps": 60,
     "width": 1080,
     "height": 1920,
     "palette": {
       "bg": "#F6F5F0",
       "primary": "#22252A",
       "accent": "#4E6351",
       "text": "#18181B"
     },
     "scenes": [
       {
         "id": "scene_01",
         "theme": "paper_dot",
         "narration": "Ada yang nanya gimana cara kerjanya? Ini penjelasannya.",
         "duration_sec": 4.0,
         "transition": "slide",
         "camera": { "zoomStart": 1.0, "zoomEnd": 1.05, "panX": -24, "shake": 0 },
         "cards": [
           {
             "type": "comment_hook",
             "x": 540,
             "y": 720,
             "headerText": "Komentar",
             "title": "Emang beneran bisa?",
             "calloutRight": "BISA ✓"
           }
         ],
         "characters": [
           {
             "id": "mascot",
             "variant": "pixel_cat",
             "pose": "talking",
             "x": 540,
             "y": 1220,
             "scale": 1.25,
             "leaderTarget": { "x": 540, "y": 860 }
           }
         ]
       }
     ]
   }
   ```
   - **Theme (`theme`):** `paper_dot`, `paper_grid`, `sage`, `dark`, `pastel_blue`, `pastel_peach`, `pastel_lavender`, `pastel_mint`, `pastel_sand` (variasikan tema antar-scene agar tidak monoton!).
   - **Kartu (`cards[].type`):**
     - `comment_hook`: kartu komentar gelap + badge jawaban (`calloutRight`).
     - `terminal`: jendela terminal gelap (`title` = perintah ketik `> ...`, `lines` = output, `headerText` = judul bar).
     - `doc_card`: kartu editorial putih berborder (`headerText`, `title` memakai **Editorial Serif + Italic `accentWord`**, `subtitle` *Italic Serif*, `lines`, `calloutLeft`, `calloutRight`, `stepBadge`).
     - `card_3d_showcase`: kartu perspektif 3D miring dengan kilau kaca & judul **Editorial Serif + Italic `accentWord`** + badge callout kanan (`calloutRight`).
     - `thumb_numbered_list`: **Neo-Brutalist Numbered List / Contekan** (daftar `1..5` dengan badge miring `LEVEL UP ↑` + panah `→` ke tag warna — sangat efektif untuk scene perbandingan, fakta cepat, atau langkah-langkah di video!).
     - `thumb_bento_grid`: **Neo-Brutalist 6-Tile Bento Grid** (grid `3×2` bernomor dengan banner gelap mengambang di atas — ideal untuk scene ekosistem, komponen, atau arsitektur).
     - `thumb_hub_spokes`: **Neo-Brutalist Central Hub + 5 Satellites** (hub sentral tersambung garis putus-putus ke 5 kartu bernomor — ideal untuk menjelaskan 5 pilar teknologi/sejarah dalam 1 scene).
     - `thumb_compare_cards`: **3 Side-by-Side Linked Cards** (3 kartu miring berjajar dihubungkan tanda `=` aksen — ideal untuk perbandingan 3 era/peran/generasi).
     - `editorial_collage_cover`: header **Editorial Serif Signature** + 2 widget variatif (`newspaper`, `notification`, `card_list`, `stacked_pages`, `rank_bars`, `tile_row`, `prompt_box`, `media_player`).
     - `checklist`: daftar item (`lines` diawali `[✓] ` atau `[X] ` untuk dicoret).
     - `stat_card`: angka statistik animasi hitung naik (`value`, `suffix`, `title`).
     - `hub_diagram`: diagram pohon modern — kartu dokumen berlipat di atas (`title`, `subtitle`) dengan garis putus-putus + titik kuning animasi mengalir ke 2–4 tile ikon squircle di bawah (`nodes: [{ label, imageSrc, checked }]`).
     - `phone_mockup`: mockup layar smartphone gelap dengan baris UI (`lines`), sorotan kotak seleksi Figma merah (`highlightIndex`), dan pil callout merah mengambang (`calloutRight`).
     - `stopwatch_split`: layout editorial split — stopwatch animasi minimalis di kiri (`value` detik), tipografi tebal di kanan (`title`, `subtitle`, `accentWord` merah besar), dan pil kuning mengambang di bawah (`calloutLeft`).
     - `slider_deck`: **Fanned Overlapping Card Cascade** (kartu bertumpuk mengipas ke kiri seperti dek kartu / `7 repo GitHub` dengan header `README.md`, badge `Public`, counter atas + tag miring hitam, serta SFX `whoosh` + `click` tiap kartu masuk).
     - `card_stack`: **Physical Slapping Card Stack + Live Counter** (tumpukan kartu `v1 → v11` yang jatuh menumpuk satu per satu di kiri dengan SFX `click` + angka counter raksasa di kanan seperti `revisi ke- 11`).
     - `alert_stack`: **3-Tier Stacked Story Card** berwarna cerah & kalem (banner judul krem-terakota di atas → jendela dialog miring putih-coral di tengah → pil solusi pastel-mint di bawah, muncul bertahap dengan SFX `pop` & `success`).
     - `code_diff`: **Code Diff Editor** berlatar gelap dengan baris `-` merah & `+` hijau yang muncul bertahap + badge diff di `calloutRight` (misal `-41 +1`).
     - `exploded_layers`: **Isometric 3D Exploded Layers** (lapisan 3D bertumpuk yang terbuka dengan garis putus-putus ke label di kanan, diisi lewat `lines: ["karakter", "teks", "latar"]`).
   - **Sound Effects Bawaan (8 SFX aktif di `templates/public/sfx/`):**
     - `pop.mp3` — *Bubbly UI pop* untuk badge/callout & kemunculan prop.
     - `whoosh.mp3` — *Airy pan whoosh* otomatis pada transisi `slide`, `overlapping`, `wipe`, `blurry` & geseran `slider_deck`.
     - `click.mp3` — *Mechanical snap tick* saat kartu `slider_deck` berhenti di tengah.
     - `chime.mp3` — Dentingan harmonik otomatis pada `stat_card` / milestone angka besar.
     - `glitch.mp3` — *Digital bitcrush zap* otomatis pada transisi `glitch` & `flicker`.
     - `paper_rip.mp3` — Efek robekan kertas otomatis pada transisi `paper_rip`.
     - `zoom_swoosh.mp3` — *Sub-bass punch + air rush* otomatis pada transisi `zoom_punch`.
     - `success.mp3` — *Ascending 3-note chime* otomatis pada `hub_diagram` & `checklist`.
   - **Writing Sync (Word-by-Word Pill & Marker Typography + 5 Font Modern Bold):** `TypewriterCaptions.tsx` memunculkan teks **kata demi kata** dalam gaya tipografi *tilted pill + marker highlight bar* berpasangan dengan **5+ font modern bold** (`Plus Jakarta Sans`, `Space Grotesk`, `Montserrat`, `Outfit`, `Poppins`) serta kombinasi warna kontras yang serasi dengan tema latar.
   - **Maskot (`characters[]`):**
     - `variant`: `pixel_cat` (default dengan lip-sync 60fps), `chibi_head`, `chibi_full`.
     - `pose`: `idle`, `talking`, `happy` (senang), `laughing` (tertawa `^ ^`), `excited` (semangat/antusias + bintang), `shocked` (terkejut `O O`), `pointing` (menunjuk papan pakai kaki kucing), `sad`, `thinking`, `walking`.
     - `glassesMode` (khusus `pixel_cat`): `on` (pakai kacamata), `off` (lepas kacamata tampilkan mata ekspresif), `lowered` (kacamata melorot ke hidung), `toggle` (animasi melepas kacamata di tengah scene).
     - `pawAction` (khusus `pixel_cat`): `none`, `point_up` (kaki kucing menunjuk papan), `cheer` (dua kaki kucing terangkat gembira).
     - `leaderTarget`: `{ x, y }` (garis putus-putus otomatis putih pada latar `dark`/`sage`, hitam pada latar terang/pastel).
   - **Posisi Writing (`captionPosition`):** `"top"` (kiri-atas di bawah TopBar), `"middle"` (tengah rapi di antara kartu atas `y: 550` dan maskot bawah `y: 1490`), atau `"bottom"` (kiri-bawah di atas safe zone UI).
   - **Efek Background (`bgEffect`):** `"none"` (default), `"growth_bars"` (grafik bar raksasa + garis tren naik animasi di belakang papan, cocok untuk scene valuasi/pertumbuhan), atau `"circuit_pulse"` (jalur sirkuit PCB menyala dengan pulsa data mengalir + via pads, cocok untuk topik hardware/komputer/AI/penutup tech).
   - **Foto Tokoh / Logo / Gambar (`props[].type: "custom_image"`):** Mendukung **10 gaya bingkai artistik** lewat `frameStyle` (WAJIB variasikan antar-scene agar tidak monoton!):
     - `"browser_window"`: bingkai jendela browser macOS 3 titik + nama file di header (cocok untuk UI, software, chip, kode).
     - `"filmstrip"`: bingkai rol film sinema klasik berlubang *sprocket* (cocok untuk sejarah film, adegan sinematik, video).
     - `"ticket_stub"`: kartu tiket arsip bergaris putus-putus + label `NO.01` (cocok untuk fakta kunci, perbandingan, artefak).
     - `"stacked_photo"`: foto 3 lapis kartu bertumpuk (kuning + abu-abu + putih) untuk efek koleksi/momen penting.
     - `"news_clipping"`: guntingan koran arsip harian krem (`ARSIP HARIAN · @THEENGINEER`) dengan caption serif italic.
     - `"cutout"`: stiker *die-cut* transparan (`rembg` via `scripts/make_cutout.py`) tanpa kotak bingkai — ideal untuk objek hero/hardware.
     - `"polaroid"`: kartu Polaroid putih berborder tebal (`imageSrc: "images/nama.jpg"`, `label: "Nama Tokoh"`).
     - `"tape"`: kartu Polaroid dengan aksen **selotip washi kuning** di atasnya (nuansa scrapbook/notebook).
     - `"sticker"`: potongan stiker bulat-tebal (*die-cut sticker*) dengan pil label hitam — sangat cocok untuk logo brand (Apple, Google, Nvidia, dll.).
     - `"circle"`: bingkai lingkaran berborder tebal + pil nama di bawah — sangat estetik untuk foto tokoh/founder agar variatif.
   - **Aturan Komposisi Artistik / Anti-Grid (WAJIB untuk Prop & Maskot):**
     - **JANGAN pernah mensejajarkan prop/icon dan maskot dalam satu garis horizontal `y` yang rata atau grid kaku seperti tabel.**
     - Buat komposisi **abstrak / kolase scrapbook** yang berjiwa seni menggunakan kombinasi:
       1. **`rotation` (kemiringan organik):** miringkan tiap item antara `-14°` hingga `+14°` secara bergantian (misal `-11`, `+8`, `-6`, `+12`).
       2. **Tinggi `y` tidak sejajar (*staggered elevation*):** variasikan `y` antar-item sejauh `60–180px` membentuk kurva lengkung (*floating arc / halo* mengelilingi maskot), tangga diagonal (*diagonal cascade*), atau kelompok bertumpuk sedikit (*overlapping corner* dengan `zIndex`).
       3. **Hierarki ukuran (`scale`):** buat **gambar/foto utama lebih besar dari maskot** (`scale: 0.96–1.32` untuk 1–2 gambar utama, `0.88–0.98` untuk 3–4 gambar), sementara maskot di-scale proporsional (`0.78–0.88`) di sisi berlawanan agar visual utama selalu jelas terbaca.
       4. **Posisi maskot variatif antar-scene:** jangan selalu menaruh maskot di pojok kanan-bawah — selang-seling antara tengah-bawah (`x: 540, y: 1400`) dikelilingi orbit stiker kiri-kanan-atas, kiri-bawah (`x: 245, y: 1390`) dengan kolase diagonal di kanan, atau kanan-bawah (`x: 830, y: 1390`) dengan Polaroid bertumpuk miring di kiri (jaga agar prop/maskot bawah tidak melewati `y: 1420` sehingga margin bawah tetap lega).
       5. **Aturan Anti-Repetisi & Wajib Foto Tokoh/Artefak:** Dilarang mengulang tipe kartu atau transisi yang sama **3 scene berturut-turut** (dicek oleh `scripts/qc_overlap.py`). Untuk topik biografi tokoh/sejarah (misal Jensen Huang, Steve Jobs), **wajib** menyertakan `custom_image` (`polaroid`, `news_clipping`, `filmstrip`, `cutout`) di minimal 40% scene, bukan hanya kartu teks.
       6. **`delayFrames`:** atur kemunculan tiap prop tepat saat nama/objeknya disebut di narasi.
   - **Pustaka Aset Vektor Bawaan (`templates/public/images/*.svg`, otomatis disalin `init_studio.sh`):**
     - **Logo Tech:** `images/logo_google.svg`, `images/logo_meta.svg`, `images/logo_nvidia.svg`, `images/logo_netflix.svg`, `images/logo_tesla.svg`
     - **Hardware & Komputer:** `images/comp_pcb.svg` (PCB hijau), `images/comp_tangled_cables.svg` (kabel kusut & putus `⚠ ERROR!`), `images/comp_sound_blaster.svg`, `images/comp_cdrom.svg`, `images/comp_gpu.svg`, `images/comp_windows_gui.svg`, `images/comp_multimedia_4k.svg`
     - **Peta Arsitektural Top-Down:** `images/sv_map_before.svg` (pedesaan/kebun 1950s), `images/sv_map_after.svg` (kota teknologi modern)
     - **Brand Avatar:** `templates/public/brand/profile_the_engineer.svg` (maskot pixel-cat `@TheEngineer` 1080×1080)
   - **Animasi Kontekstual (`props[].type`):** Opsional, gunakan **hanya jika benar-benar sesuai konteks scene**:
     - Antariksa & Sinyal: `stars_moon`, `rocket`, `space_shuttle`, `satellite`, `radio_wave`, `radar_dish`, `airplane`
     - Teknologi & AI: `computer`, `cyberpunk_robot`, `gadgets` (MacBook + Tablet + HP), `brain`, `lightbulb`
     - Bisnis & Data: `before_after_chart` (grafik perbandingan *before/after*), `chart_up`, `money`, `clock`, `target`, `shield`, `heart`, `warning_sign`, `question_mark`, `custom_image`
   - **Transisi (`transition`):** Variasikan antar-scene agar ritme video terasa hidup dan sinematik (jangan pakai `slide` terus-terusan!):
     - `spatial_pan` / `spatial_pan_right` / `spatial_pan_up` / `spatial_pan_down`: **Continuous World-Space Camera Pan** — kanvas bergeser mulus seolah semua scene berada di satu papan besar yang sama.
     - `glitch`: RGB chromatic split + jitter + scanline digital (cocok untuk twist, krisis, atau topik tech/AI/chip).
     - `overlapping`: scene baru meluncur & membesar menimpa scene lama yang sedikit mengecil & meredup (modern editorial feel).
     - `flicker`: kedipan shutter/strobe cepat penuh energi (cocok untuk momen dramatis atau pengungkapan fakta mengejutkan).
     - `blurry`: *cross-blur* sinematik yang halus dari buram ke tajam (cocok untuk perpindahan era/waktu atau penutup reflektif).
     - `zoom_punch`: *crash zoom / whip zoom* viral — scene lama menembak maju cepat (*zoom in + blur*) lalu scene baru masuk dengan momentum elastis (sangat populer untuk hook, reveal angka besar, dan punchline).
     - `paper_rip`: efek robekan kertas (*torn-paper edge wipe*) bergerigi putih menyapu layar — sangat estetik dan viral untuk video bergaya *notebook / scrapbook motion-graphics*.
     - `fade`: transisi *crossfade* lembut klasik.
     - `slide`, `wipe`, `none`: pan horizontal klasik, sapuan, atau *hard cut*.

## Tahap 2: Voiceover, Word-Level Timestamp & Auto-Sync

Tersedia **3 opsi voiceover** (pilih sesuai kebutuhan):

1. **Opsi A — Gemini AI Studio TTS Otomatis (Paling Natural / Mirip Manusia, butuh `GEMINI_API_KEY`):**
   ```bash
   GEMINI_API_KEY="your_key" /home/luqmanul/.gemini/config/skills/storytelling-animator/.venv/bin/python \
     /home/luqmanul/.gemini/config/skills/storytelling-animator/scripts/generate_tts_and_subs.py \
     --storyboard project/storyboard.json \
     --out project/audio \
     --provider gemini \
     --voice Orus \
     --single-call
   ```
   *(Flag `--single-call` sangat disarankan untuk free tier agar seluruh naskah disintesis dalam 1 request API saja tanpa terkena rate limit 429. Bisa ganti `--voice` ke `Orus`, `Puck`, `Kore`, `Aoede`, `Charon`, dll.)*
   - Untuk mode Edge TTS (`--provider edge`), default-nya memakai suara multilingual (`en-US-AndrewMultilingualNeural` atau `en-US-AvaMultilingualNeural`) agar istilah Inggris (`SpaceX`, `Starlink`, `AI`) diucapkan dengan pelafalan Inggris yang natural, bukan logat Indonesia.

2. **Opsi B — Import Audio Manual dari `aistudio.google.com/generate-speech` (Gratis via Web UI / Rekaman Sendiri):**
   Download file audio dari AI Studio (`.wav`/`.mp3`), lalu jalankan:
   ```bash
   /home/luqmanul/.gemini/config/skills/storytelling-animator/.venv/bin/python \
     /home/luqmanul/.gemini/config/skills/storytelling-animator/scripts/generate_tts_and_subs.py \
     --storyboard project/storyboard.json \
     --out project/audio \
     --from-audio path/to/aistudio_voice.wav
   ```

3. **Opsi C — Edge TTS (Gratis Tanpa API Key):**
   ```bash
   /home/luqmanul/.gemini/config/skills/storytelling-animator/.venv/bin/python \
     /home/luqmanul/.gemini/config/skills/storytelling-animator/scripts/generate_tts_and_subs.py \
     --storyboard project/storyboard.json \
     --out project/audio \
     --provider edge \
     --voice id-ID-GadisNeural \
     --rate "+18%"
   ```

Semua opsi di atas otomatis menghasilkan `project/audio/voiceover.mp3` (dengan *auto-trim silence* & jeda antar-scene rapat `--gap-ms 80`), `project/audio/captions.json`, serta menyinkronkan `duration_sec` dan `totalFrames` di `project/storyboard.json`.

## Tahap 3: Setup & Komposisi Proyek Remotion

1. Jalankan skrip setup untuk menginisialisasi `remotion-studio/`, menginstal `@remotion/transitions` & `@remotion/google-fonts`, serta menyalin seluruh template, `Root.tsx`, `public/sfx/`, dan `voiceover.mp3`:
   ```bash
   bash /home/luqmanul/.gemini/config/skills/storytelling-animator/scripts/init_studio.sh remotion-studio
   ```
2. **BGM & Auto-Ducking:** Disarankan menyalin musik latar ke `remotion-studio/public/audio/bgm.mp3` dan set `"audio": { "bgm": "audio/bgm.mp3", "bgmVolume": 0.18 }` di `storyboard.json` (volume otomatis turun saat narator berbicara).
3. Jalankan QC pre-render untuk cek overlap & anti-repetisi layout:
   ```bash
   /home/luqmanul/.gemini/config/skills/storytelling-animator/.venv/bin/python \
     /home/luqmanul/.gemini/config/skills/storytelling-animator/scripts/qc_overlap.py project/storyboard.json
   ```

## Tahap 4: Verifikasi Visual, Render MP4 & Generate `thumbnail.png`

1. Render video final atau langsung generate 2 ukuran thumbnail (saat membuat thumbnail, **TIDAK perlu generate `preview.png`** — langsung render `out/thumbnail_<topik>.png` dan `out/thumbnail_<topik>_3x4.png`). Untuk verifikasi video, ambil cuplikan frame jika diperlukan:
   ```bash
   cd remotion-studio
   npx remotion still src/index.ts MainStory out/preview_hook.png --frame=55
   npx remotion still src/index.ts MainStory out/preview_mid.png --frame=1200
   npx remotion still src/index.ts MainStory out/preview_end.png --frame=2400
   ```
2. Periksa hasil gambar preview. Jika sudah rapi, render video final Full HD 60fps:
   ```bash
   npx remotion render src/index.ts MainStory out/final_story.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p
   ```
3. **WAJIB generate 2 ukuran thumbnail** pada setiap produksi video (atau saat user meminta pembuatan/redesain thumbnail) dengan mengikuti panduan lengkap di **[references/thumbnail_design_system.md](references/thumbnail_design_system.md)** (*THEENGINEER THUMBNAIL DESIGN SYSTEM*):
   - **`out/thumbnail_<topik>.png` (`1080×1920`, rasio 9:16)** untuk Reels/Shorts/cover vertikal.
   - **`out/thumbnail_<topik>_3x4.png` (`1080×1440`, rasio 3:4)** untuk **TikTok / Instagram Cover Grid 3:4** (gunakan `--props` dengan `"width": 1080, "height": 1440`, otomatis dibaca oleh `calculateMetadata` di `Root.tsx`).
   - **Wajib baca `references/thumbnail_design_system.md`** sebelum mendesain thumbnail agar mematuhi 100% Brand Identity, Visual Hierarchy, Creative Thinking Process (6 langkah), dan Quality Control.
   - **Shared Tokens:** Typography/outline/shadow navy `#101A30`, card/polaroid `#FFFFFF`, tape `#F5DC5A`, teks banner `#FFFFFF`, maskot pixel-art warna asli (jangan di-tint).
   - **Pilih TEPAT 1 Color Theme sesuai kategori konten** (dilarang mencampur primary accent antar-tema):
     - **Tema A — Business & Tech Story (`theme: "thumb_business"`):** BG `#FFF0E5`, Primary `#D94B0B`, Secondary `#F6C7A9` (tokoh, konflik bisnis, profil perusahaan seperti Apple / Jobs vs Cook).
     - **Tema B — Computer History & Engineering (`theme: "thumb_engineering"`):** BG `#D9F8EF`, Primary `#008568`, Secondary `#9BE3D5` (sejarah komputer, hardware, microchip, arsitektur sistem).
     - **Tema C — Tech News & Future Tech (`theme: "thumb_future"`):** BG gradient `#E3F4FD → #E8E9FB`, Primary `#0077B6`, Secondary `#BDE4F8` (robotika, AI, tren masa depan + siluet blueprint/schematic).
     - **Tema D — Tech History & Evolution (`theme: "thumb_history"`):** BG gradient `#EDE6FB → #F6E3F0`, Primary `#6D28D9`, Secondary `#D9CCF7`, Tertiary `#F4B6D2` (asal-usul, then-vs-now, evolusi kawasan/era seperti Silicon Valley).
   - **WAJIB Gaya Judul Standar (`editorial_collage_cover`):** SELALU gunakan desain header **Editorial Serif Signature** untuk semua thumbnail — pil gelap atas (`✦ @TheEngineer · [Kategori]`), judul besar *Playfair Display Serif* dengan 1 frasa inti *Italic* berwarna primary accent + ikon sparkle `✦`, serta subjudul 2 baris *Italic Serif* tepat di bawahnya. Di bawah header, variasikan kontennya menggunakan 2 widget berbeda (`newspaper`, `notification`, `card_list`, `stacked_pages`, `rank_bars`, `tile_row`, `prompt_box`, `media_player`) + kolase frame variatif sekitar maskot, ATAU set `calloutLeft: "none"` untuk memasangkannya dengan 4 board infografis neo-brutalist (`thumb_numbered_list`, `thumb_bento_grid`, `thumb_hub_spokes`, `thumb_compare_cards`).
   - Saat diminta membuat thumbnail, berikan ringkasan konsep (Creative concept, Headline, Color theme + alasan, Layout) **dan langsung render desain finalnya (`PNG`)**.
4. Laporkan lokasi file `out/final_story.mp4`, `out/thumbnail.png`, durasi total, dan ringkasan scene ke user.
