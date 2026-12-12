# 12 Days of Guildmas · Cabin Valley Edition

## 1. Stop O · Yule Valley (`gingerbread-village/`)
Cozy cabin valley with three keyboard-accessible cabins (chimney smoke, glowing windows), a **Gift Match** memory game (8 pairs), and a Yule Warmth meter. Respects `prefers-reduced-motion`.

Preview: `cd gingerbread-village && python3 -m http.server 8080`

## 2. Stop D · TODO Digest Elf (`automation/` & `.github/workflows/`)
GitHub Actions & Python automation that finds TODO/FIXME markers, uses `git blame` to attribute each to an author and age, and publishes a per-author `TODO_DIGEST.md` to the GitHub Step Summary.
