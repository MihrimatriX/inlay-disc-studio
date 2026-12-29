# Changelog

## 0.4.1 — Clean build, new website

- The app is the same as 0.4.0, built again from a clean checkout.
- Website: one screen laid out like the card in the back of a CD case. The four disc menus are its track list; the long
  feature list and questions are left to the user guide. Turkish and English pages, as before.

## 0.4.0 — New disc, language, safer closing, dependency updates

- Başlangıç starts a new disc: a folder chosen or dropped there used to join the open project, and nothing in the UI
  called `project.new`. "Ekle" and drops on Disk içeriği still add. An unnamed project stays under Son projeler with its
  own name ("Otomatik kaydedildi").
- Ayarlar › Dil: Türkçe or English. It changes the builder (standard template labels too) and the open project's disc
  menu; a project opened later keeps the language it was made in. The en-US strings existed, but nothing could select them.
- Closing the window during a burn asks first, then waits for the drive to stop; it used to cancel at once.
- Burning and erasing show their progress, and cancelling stops the drive: IMAPI2 could not call Inlay's event classes.
- A write-protected disc is no longer offered for burning, and burning to one says so.
- A damaged or missing `.discproj` says so and leaves the open project alone (double-clicking one crashed Inlay). Host
  calls that fail behind a button show their message instead of doing nothing.
- A damaged poster or cover no longer leaves the screen at "İçerik inceleniyor"; the disc is made without that picture.
- Undo, redo and Kaydet buttons on Disk içeriği and Disk menüsü; "Klasörde göster" after an ISO is saved.
- Security: Vite 8.4.6 (one critical audit entry, seven advisories in the dev server), Magick.NET 15.1.2 (ImageMagick's
  decoder memory-safety fixes; Inlay opens pictures it did not make), Fluid 3.0.1 (stack overflow from deeply nested
  templates), .NET SDK 10.0.405 (the installer ships its runtime). `npm audit` runs in CI, Dependabot opens weekly updates.
- All other npm and NuGet packages and the GitHub Actions are at their latest version, except: FluentAssertions 7
  (ADR 0002), ProtectedData 10 and @types/node 24 (they follow .NET 10 and Node LTS), and the FFmpeg pin (below).
- CI drives the real builder through its screens and keeps the pictures as the `builder-screens` artifact.
- Inlay's own code is under the MIT licence (`LICENSE`).
- Website: the four disc menus come first and are switched like a disc menu (arrow keys, no script); an English page, a 404
  page and a sharing picture; new screenshots here and in the user guide. It showed `Directory.Build.props`' version beside
  a download of the latest release; now it shows that release's, and a release updates the page.
- `disc.yml` keeps the setup it tested as the `InlaySetup` artifact for 14 days, to try by hand before a release.

### Lighter updates while editing, analysis and match feedback

- Disk menüsü › theme settings: a slider or colour picker sends its value when the drag ends or the picker closes, not
  on every input event. A 30-step drag used to make 30 `theme.setting` calls, each a project clone for undo, a Fluid
  render, a full state push and a preview reload; now it makes one. The slider's number follows the drag locally.
- `Session.SetSetting`: repeated changes of one setting within 1,5 s (arrow keys on a slider) make one undo step, so a
  single adjustment no longer fills the 100-step history.
- `KeyStore`: the decrypted keys are kept in memory and read again only when `keys.dat` changes (time and size). Every
  view update asked for all six keys, each a file read and a DPAPI decrypt.
- Analysis progress pushes the view at most ten times a second instead of once per file.
- Disk içeriği while analysing: the toolbar note gives the percentage ("İçerik inceleniyor… %42"), a 2 px accent bar
  runs along the panel's top edge, and two shimmering placeholder rows stand where the next items will land (the
  "İçerik inceleniyor" paragraph under an empty table is gone).
- Rows and "Bu film hangisi?" candidates without a poster show the kind's icon instead of an empty box.
- "Bu film hangisi?": the chosen candidate keeps an accent ring while the lookup runs, and the other choices wait.
- Screens fade in (180 ms, 4 px rise) when they open; reduced motion turns it off.
- CI and releases pin FFmpeg to BtbN `autobuild-2026-10-31-12-59` (n8.1.3-27) instead of `latest`: the n8.1.4 build of
  2026-12 segfaults in libkvazaar, so the HEVC fixtures could not be made and eight media tests failed.

## 0.3.1 — Films found by a looser name, frame thumbnails, full-screen preview

- `Tmdb` search: TMDB wants every word of the query in the title, so a file named differently in its last words
  ("Bir Böceğin Hayatı" for TMDB's "Bir Böceğin Yaşamı") found nothing and the user had to type the film in by hand.
  A search without results is retried a word shorter, down to two words, for films and series alike; the candidates
  go to "Bu film hangisi?" as before. A failed request (offline, 429) is not retried.
- Disk içeriği: a film or series without a poster (no key, offline, typed in by hand) shows the frame taken for its
  backdrop instead of an empty box.
- Menu preview: a full-screen button in the corner fills the window with the 16:9 render; Esc or the button leaves.
- The launcher's media probe waits up to 10 s for playback to start (a cold LibVLC start on a busy CI runner took
  longer than 3 s).

## 0.3.0 — OMDb, fanart.tv, key tests, detail pages, ready for physical burns

- `Omdb` / `FanartTv` / `MovieLookup` (`Online/Movies.cs`): after a TMDB match, OMDb adds IMDb, Rotten Tomatoes and
  Metacritic scores by the match's IMDb id, and fanart.tv fills in the logo, backdrop or poster TMDB has none of
  (Turkish art first). TMDB now returns `imdb_id` and, for shows, `external_ids` (TheTVDB id). Both services credit
  themselves on the disc. Steam's Metacritic score goes on game discs.
- Ayarlar › Çevrimiçi bilgiler: keys grouped per service, OMDb and fanart.tv fields, and **Test et** (`keys.test`):
  one uncached request with the saved key; 400/401/403 reads "Anahtar kabul edilmedi", anything else "Servise
  ulaşılamadı". The page's copy of the key list is gone; it comes from `Session.KeyNames`.
- Detail pages: the film info line adds the certification and IMDb score, and the sheet gains **Hakkında** (the full
  overview the hero cuts to one sentence, director, writer, scores); the sheet button reads "Ayrıntılar" when there
  are no chapters. Series show IMDb in the info line. The game info line gains the year (§4.5 "tür · yıl · sürüm", as
  in `t4-oyun`), and a "Sistem gereksinimleri" link beside the compatibility line opens the description, Metacritic
  and Steam's full requirements (OS, CPU, GPU, RAM, DirectX, storage), which discs carried but never showed.
- Schema: `ratings` on movie/series/app and `app.year` (docs/contract-changes.md).
- Physical burn tests: `%LOCALAPPDATA%\Inlay\logs\jobs.log` records each long job's start (version, Windows, drive and
  disc), stage changes with the drive's speed, and the result or the raw error with its HRESULT;
  docs/burn-checklist.md says what to install and what to send back.
- One version for everything (`Directory.Build.props`): Inlay.exe was 1.0.0 and discs said "0.1.0" in `disc.builder`;
  the installer script reads the same number.
- CI: the media fixtures no longer race between the two test processes that generate them, and the launcher
  integration tests skip on CI like the LibVLC one (they need a desktop session).
- Removed: unused images (design/img/ch3, three site screenshots), Win32 constants and a P/Invoke nobody called,
  dead ds.css rules (`.focus-ring`, `.view.scroll`, `.btn .spin`, `.row-title`, `.doclist`), `.sr-only`, four unused
  disc strings, the npm packages `codemirror`, `@codemirror/lint` and `@fontsource-variable/outfit`, and duplicate
  helpers (`MediaOf`, IMAPI2 `Present`/`Com`).
- MSIX packaging removed: releases ship `InlaySetup.exe`, and Windows would not install the unsigned MSIX anyway.
  `scripts/package-installer.ps1` lays out the builder itself (`package-builder.ps1` and its `-LayoutOnly` are gone),
  and the site preview helpers `.claude/launch.json` and `scripts/serve.mjs` went with it.

## Installed games start from the disc

- Installer-only game discs: after "Kur" succeeds the primary button becomes "Oyna" and starts the installed copy,
  found through the registry Uninstall keys (`disc.runInstalled`, docs/contract-changes.md).

## Media is not converted by default

- `NormalizationPlanner`: with "Maksimum uyumluluk" off (the default), audio and video go on the disc untouched; WebView2
  plays what it can and LibVLC the rest. The §6.1 remux/faststart/AAC/FLAC/transcode steps now run only with the option on.

## Installer and website

- `src/Inlay.Setup` → `InlaySetup.exe`: NativeAOT, task-dialog UI in Turkish, per-user install (no admin) with Start
  menu/desktop shortcuts, `.discproj` association, Settings › Apps entry and `Uninstall.exe`. An update unpacks next to the
  old version and swaps folders at the end, and the user data in `%LOCALAPPDATA%\Inlay` is kept unless the user asks.
  `scripts/package-installer.ps1` builds it (`package-builder.ps1 -LayoutOnly` lays out the builder).
- `site/` + `scripts/build-site.mjs`: the Turkish product page (screens, disc templates, how to try, FAQ), the builder's
  tokens and Geist, no external requests; axe-clean at desktop and phone width.
- `.github/workflows/pages.yml` (GitHub Pages) and `release.yml` (tag → InlaySetup.exe on a release, signed when the
  certificate secrets are set).

## Deliverables (§14)

- `README.md` (developer setup, keys, build, tests, sample, packaging), `docs/user-guide.md` (Turkish, with screenshots in
  `docs/img`), `docs/theme-authoring.md` (now with `disc.autoplay`/`disc.remote` and the preview).
- `Inlay.exe --iso out.iso [--title …] sources…|project.discproj`: the full pipeline without a window.
- `scripts/make-sample.mjs`: the film disc and the mixed collection of `samples/manifest.mixed.json` (film, album,
  photos, manual); both ISOs build headlessly (`artifacts/sample`, not committed).
- `scripts/package-builder.ps1`: MSIX (self-contained builder, UI, templates, launcher, LGPL FFmpeg, LibVLC, .discproj
  association); signs when a certificate is given, otherwise warns that it is unsigned. Ayarlar › Gelişmiş warns when
  the launcher that goes on discs is unsigned (§10).
- M8 (CD-Extra) stays out, as decided (ADR 0005).

## M7 — Burning and verification

- `Burner` (IMAPI2, ADR 0014): blank/size/medium checks with the real free space, exclusive access, recommended
  or slowest speed, progress and drive speed from `DDiscFormat2DataEvents`, cancel, closed media, sleep blocked,
  one write at a time; IMAPI2 errors mapped to no disc / not blank / too small / buffer underrun / busy /
  write-protected / unsupported.
- Verification: SHA-256 before writing, read back after an eject/reload, report with mismatched and missing files
  and a read-speed graph; ISO burns compare the data area sector by sector.
- Araçlar: ISO kalıbı yaz, Diski sil (quick erase of CD-RW/DVD-RW with confirmation), Disk kopyala (raw read of a
  data disc to an image, then burn; ADR 0004).
- Builder: "Diske yaz" / "Disk tak" (opens the tray) / "ISO olarak kaydet" per §3.5, "Takılı disk bu içerik için
  küçük", the burn dialog with "Bitince kontrol et ve diski çıkar" (changeable while writing), x speed, IMAPI2 time
  estimate, "Disk hazır" + "Bir kopya daha" (no second preparation), calm error texts; drive list refreshes on
  WM_DEVICECHANGE; Gelişmiş: recorder, speed, verification.
- `scripts/window-shot.ps1`: window-only captures through PrintWindow (popups and window regions included), used
  by the LibVLC probe, so nothing else on the screen can reach a capture.
- Tests: speed choice, error table, verification and disc copy against a mounted ISO, recorder choice and drive
  text; the physical burns are on `docs/burn-checklist.md` (no recorder on the development machine).

## M6 — Builder UI and editor

- `Inlay.Builder` (WPF + WebView2, `Inlay.exe`): native 44 px title bar with Snap Layouts on the maximize button, dark
  frame, Geist; the React 19 / Vite UI from `ui/builder`; dialogs, folder/file drop, preview origin, ISO export (ADR 0013).
- `Session` engine: `.discproj` (sources, removals, kind corrections, matches, renames, menu and template choices,
  embedded user template), staged rebuilds, undo/redo, autosave, relink of moved sources; TMDB/IGDB/Steam/SteamGridDB
  lookups with inline "Bu film hangisi?" cards; capacity suggestions; drive detection (`Recorders`, IMAPI2).
- Screens matching `design/screens/01–03` and the 04 dialog: Başlangıç (kinds, drop, drive capsule, recent projects),
  Disk içeriği (table, parts, notes, context-menu correction, F2 rename, Delete, ruler with CD/DVD/DVD DL marks and
  suggestions), Disk menüsü (live preview, template cards incl. variants, Disk takılınca, name, icon, remote control,
  generated settings form, sections editor), progress dialog, Ayarlar with Gelişmiş and API keys (DPAPI).
- Code mode: CodeMirror 6 (lazy chunk, `ui/editor`) with Liquid highlighting and variable/filter completion, the live
  render beside it, data tree that inserts `{{ items['id'].title }}`, lint panel; copy-and-edit of a standard
  template, `.disctheme` import/export; lint errors block the disc.
- Preview is the hosted render on `https://disc.local/` with the SDK on a stand-in launcher (`ui/disc-sdk/src/preview.ts`).
- Schema: `disc.autoplay`, `disc.remote` (standard runtime and launcher honour them). Gamepad input is no longer
  handled twice when the Gamepad API also sees the pad.
- i18n: all builder text under `builder.*` in both languages. `ui/tokens.css` (faint raised to 4.5:1).
- Tests: engine (rows, menu edits, sections, corrections, removal, rename, copy-and-edit + lint blocking, .disctheme
  round trip, .discproj reopen, preview origin, RPC, ISO export); UI helpers and i18n parity (Vitest); screens captured
  from the page over CDP with axe-core clean on all of them (`scripts/builder-shot.mjs`, `docs/builder-checklist.md`).
- `scripts/make-sample.mjs`: the sample film folder (synthesized media, design/img art). CI now builds the SDK and UI.

## M5 — LibVLC

- `Inlay.Launcher.Player`: LibVLCSharp 3.10.2 session (AOT-safe), LibVLC 3.0.23 loaded from the disc's
  `.disc/player`; play/pause/seek/volume/audio and subtitle tracks, external subtitle slaves.
- Launcher: libvlc engine in a video popup over the menu, the shared controls in a WebView2 overlay clipped to its
  panels (ADR 0012), `player.*` commands, 250 ms state events, media keys (WM_APPCOMMAND) and XInput for both
  engines, full screen, `--probe-media` headless check.
- `LibVlcPlugins`: per-disc plugin pruning by container, codec and subtitle format; `DiscOutput` ships the pruned
  player with the LGPL notice and text and raises `libvlc-missing` when the runtime is absent.
- SDK: overlay mode, html → LibVLC fallback on decode failure, progress for LibVLC playback, one player look for
  both engines (contract-changes.md).
- Tests: pruned plugin set plays each container/codec headless through the AOT launcher (TTA and Ogg Vorbis
  stay on the html engine, see PruningTests); HEVC + DTS film end to end — analysis picks libvlc, disc carries
  the pruned runtime, the launcher plays it with the overlay controls, closing stops playback. APE has no sample
  in the fixtures (FFmpeg cannot encode it), so it is covered by the plugin list only.

## M4 — Templates

- `Inlay.Theming`: theme packages from folders (with the shared layer) or `.disctheme` zips (schema-checked,
  zip-slip refused, 64 MB cap), settings resolution (auto colours from the palette), Fluid render with a data-only
  model and step/recursion limits, filters `duration`/`clock`/`filesize`/`relurl`/`t`/`json`, CSS variables and
  the CSP meta tag injected, unhosted `Menu.html` render with the SDK inline, §7.1.5 lint.
- Five standard templates (`themes/standard-*`) over shared views and `ds.js` (ADR 0010): Sinema (+ Sade), dizi,
  film koleksiyonu, Albüm with the music bar, Galeri with mosaic and Ken Burns slideshow, Oyun with the
  compatibility line, program paketi, belge, karışık ana menü, Hakkında. Outfit embedded (OFL).
- SDK: shared full-screen film player, watch progress (`disc.progress`), shuffle, trailer/extra playback by disc path
  (ADR 0011, contract-changes.md). Schema: `app.logo`. CSP: `style-src 'self' 'unsafe-inline'`.
- `DiscOutput`: manifest, rendered UI, Menu.html, disc icon, autorun.inf, licenses and Baslat.exe on top of the
  materialized content.
- Tests: filters, settings, packages, every standard theme × every sample without lint errors, escaping, lint rules,
  golden HTML (`tests/golden`), and the full chain — folder → analysis → ISO → mounted disc → launcher → menu
  (fonts from the disc, film plays in the shared player).
- Verified on the reference discs in the real launcher (`scripts/screenshot.mjs`): screenshots match
  `design/screens/t1–t4`, every control reachable by arrow keys, axe-core WCAG A/AA clean; Lighthouse
  accessibility 100 (`docs/template-checklist.md`). Theme authoring guide: `docs/theme-authoring.md`.

## M3 — Analysis + normalization

- `Inlay.Media`: ffprobe model (languages to BCP 47 incl. ISO 639-2/B, HDR10/HLG/Dolby Vision), the §6.1
  `NormalizationPlanner` (pure), FFmpeg arguments per plan (faststart, MKV→MP4 remux, default AAC stereo track,
  copies of AC3/E-AC3/DTS, OpenH264/NVENC/QSV/AMF transcode with HDR tone mapping, FLAC/Opus), WebVTT and frame
  grabs, `FfmpegQueue` (bounded parallelism, `-progress` reporting, cancel kills and deletes), MP4 `moov` check,
  image pipeline (≤ 2560 px display copy, AVIF for HEIC/RAW/TIFF/PSD, 400 px WebP thumbnails, width-limited
  artwork), BlurHash encoder.
- `Inlay.Theming`: OKLab k-means palette with WCAG guarantees (text/bg ≥ 7, accent/bg ≥ 3, accentText/accent ≥ 4.5).
- `Inlay.Analysis`: scanner (§5.1), name parsers (release names, S01E01/1x01/Sezon/Bölüm, game installer noise,
  ids, Joliet-safe segments), §5.2 classifiers with confidence and user corrections, §7.0 `OpeningView`,
  local metadata (TagLib, EXIF incl. offset and GPS, Kodi .nfo, PE/MSI version info, 256 px icons, Authenticode,
  prerequisites and their silent switches), online providers (TMDB movie/TV with Turkish-first logo and
  certification, IGDB with Twitch token cache and 4 req/s bucket, Steam store with Turkish/English requirement
  parsing, SteamGridDB, game chain with §5.3 hero priority and attribution), 30-day response cache, DPAPI key store,
  `Composer` → `DiscDraft` (ADR 0009), `Materializer`, capacity suggestions.
- Tests: every §6.1 row on synthesized media (cached in %TEMP%, none committed); bit-exact MKV→MP4 remux, lossless
  FLAC conversion, DTS/AC3 copies, HDR→SDR transcode, cancellation; every §7.0 row; classifier scenarios; providers
  against recorded responses; a mixed drop composed into a schema-valid manifest and materialized.
  Not synthesizable here and covered by probe JSON instead: APE, PGS, DSD, Musepack; HEIC/CR2 decoding is checked
  as a codec capability.
- ADRs 0008 (H.264 via OpenH264 under the LGPL build), 0009 (DiscDraft).

## M2 — Launcher

- `Inlay.Launcher` → `Baslat.exe`: NativeAOT, 8.7 MB single file, Win32 window (Per-Monitor-V2, dark title bar,
  Mica), single instance per disc, WebView2 profile under `%LOCALAPPDATA%\Inlay\Launcher\<disc>`, F11 / HTML
  fullscreen, disc icon as window icon, no-WebView2 task dialog (open Menu.html / download the Runtime).
- WebView2 via generated `[GeneratedComInterface]` bindings + statically linked loader (ADR 0006).
- `https://disc.local` virtual host, SDK injected before page scripts, navigation outside disc.local cancelled,
  new windows blocked, every non-disc request answered 403 (ADR 0007), manifest checked against the embedded schema.
- Bridge (`{v,req,cmd,id,opts}`): run/install/open/openFolder/url with allow-list, path-escape guard, confirm text,
  UAC (`runas`, MSI via msiexec), busy, action-started/exited, closeLauncher, exit 3010 → reboot-required;
  installBundle through one elevated `--bundle-worker` (named-pipe progress), prerequisites before "Kur";
  system (incl. `memoryBytes`, see contract-changes.md), setFullscreen, close. Shell-engine media opens in the
  default app; libvlc playback lands in M5.
- `ui/disc-sdk`: `window.disc` (5 KB), html playback in page elements, shared audio queue for playlists,
  slideshow hand-off to the template, unhosted (Menu.html) fallbacks.
- Fixed `RelPath.Resolve` at drive roots (`E:\`), found by the integration test.
- Tests: launcher units (fake shell), bridge protocol, schema-checked loading, SDK (Vitest), and the §12
  integration test: ISO → mount → Baslat.exe from the disc → Playwright over CDP (allow-list, html video plays).
  The elevated bundle worker needs a real UAC prompt and is checked manually.

## M1 — ISO + autorun

- `Inlay.Core`: `MediaCapacity` (§8.4 table, 1.5 % file system share), `DiscLabel` (Turkish-safe A–Z0–9_ labels),
  `DiscFileSystem` (UDF only when a file is ≥ 4 GiB, Joliet name check), `Autorun` (UTF-16 autorun.inf, AutoPlay text
  from `disc.home`), `RelPath` (schema-equal validation + root-escape guard), `Text` (shared `i18n/*.json`, tr-TR/en-US).
- `Inlay.Imaging`: `DiscIcon` — 16–256 px ICO, 256 px frame as PNG; user icon > rounded cover > default disc.
- `Inlay.Burn`: `DiscImage` — IMAPI2FS image (ISO9660+Joliet+UDF 2.01 or UDF only), hidden `.disc`, ISO export
  with progress and cancellation.
- Tests mount the ISO: label, hidden `.disc`, Explorer icon from autorun.inf; opt-in 4 GiB UDF-only test (`INLAY_SLOW_TESTS=1`).
- ADRs 0003 (late-bound IMAPI2), 0004 (disc copy in scope), 0005 (CD-Extra deferred).

## M0 — Skeleton

- Repo layout per `docs/app-prompt.md` §3: `schemas/`, `samples/`, `sdk/`, `design/` moved to the root.
- .NET 10 solution (`Inlay.slnx`), central package management, Microsoft.Testing.Platform runner.
- `Inlay.Core`: manifest and theme contract records + AOT-safe `InlayJson` source-generated context.
- Contract tests (xUnit): samples round-trip losslessly and validate (JsonSchema.Net); strict deserialization.
- Contract tests (Vitest + Ajv 2020): samples validate; path traversal, non-https url action and unknown fields are rejected.
- `sdk/manifest.ts` is regenerated by `npm run gen:types` (json-schema-to-typescript 16); `home` is now fully typed. A test fails if it is stale.
- Typecheck covers `sdk/`, `tests/` and `scripts/` (root `tsconfig.json`, bundler resolution like Vitest).
- CI: GitHub Actions on windows-latest.
- ADRs 0001 (hand-written models), 0002 (FluentAssertions 7.2.x).
