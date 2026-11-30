# Duel Senja — KALA vs BAYU

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Dimasskuy/makefun-two-player-fighting-game-20261130/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Dimasskuy/makefun-two-player-fighting-game-20261130/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A make.fun entry for [`best-two-player-fighting-game-20261129-1200`](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200):
an original two-player fighting game that plays offline in a desktop browser.

Game fighting 2 pemain di satu keyboard, dimainkan offline di desktop Chrome.
Dua pendekar bertarung di dermaga pelabuhan saat senja: KALA, ember pelabuhan,
melawan BAYU, angin selat. Best-of-3 ronde, 60 detik per ronde.

## Cara main

Buka `game/index.html` lewat server statis (jangan dibuka langsung dari file,
modul ES butuh HTTP):

```sh
node serve.ts
# lalu buka http://localhost:8080
```

Di layar judul tekan **Enter** untuk mulai. **P** jeda, **R** rematch setelah
match selesai, **Enter** kembali ke judul.

## Kontrol

| | P1 — KALA | P2 — BAYU |
| --- | --- | --- |
| Gerak | A / D | ← / → |
| Lompat | W | ↑ |
| Block | S | ↓ |
| Jab | F | , (koma) |
| Heavy | G | . (titik) |
| Special | H | / (slash) |

Ketuk arah dua kali dengan cepat untuk dash.

## Jurus

- **Jab** — cepat, jangkauan pendek, damage 5.
- **Heavy** — lambat, jangkauan sedang, damage 12, knockback besar.
- **Special** — butuh meter 50. KALA melempar Ember Bolt (proyektil api);
  BAYU melesat dengan Gale Dash (serangan dash). Meter terisi dari pukulan
  yang kena dan yang diterima.
- **Block** — tahan damage jadi 1 (chip), tapi kena blockstun. Tidak bisa
  block sambil menyerang atau di udara.

## Rasa (game feel)

Hit-stop singkat tiap pukulan kena, screen shake berbasis trauma, spark
partikel tiap hit, knockback, flash putih saat kena, squash-stretch saat
lompat dan mendarat. Suara disintesis WebAudio (pukul, block, KO, klik) —
tanpa file audio.

## Struktur file

```
game/
  index.html        halaman game
  src/
    config.js       semua angka tuning, warna, definisi petarung
    random.js       RNG seed (mulberry32) untuk adegan deterministik
    input.js        keyboard dua pemain + dash double-tap
    fighter.js      state machine satu petarung (gerak, serang, kena hit)
    combat.js       match: ronde, timer, proyektil, hit, menang/kalah
    effects.js      spark partikel, shake trauma, hit-stop
    audio.js        SFX sintetis WebAudio
    stage.js        latar pelabuhan senja (parallax, laut, lampion)
    hud.js          health bar, timer, ronde, meter special
    render.js       gambar petarung + layar (judul, jeda, menang)
    shots.js        adegan screenshot ?shot=1..4
    main.js         boot + loop utama
main.ts             program hand-in: salin game/ + screenshots/ ke /output,
                    tulis /output/dossier.json via vendor/makefun-game.ts
serve.ts            server statis untuk play-test lokal
vendor/
  makefun-game.ts   library make.fun (salinan kit, tanpa diubah)
shots.json          daftar 4 shot + query-nya
screenshots/        4 screenshot game (cover: 1-title.jpg)
```

## Screenshot

Tiap shot deterministik dari world segar (seed tetap), siap saat
`window.__shotReady` true:

- `?shot=1` — layar judul di atas dua petarung idle
- `?shot=2` — duel tengah: saling pukul + spark
- `?shot=3` — special Ember Bolt melayang, health BAYU berkurang
- `?shot=4` — layar KO / pemenang match

## Lisensi

MIT — lihat `LICENSE`.
