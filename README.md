<p align="center"><img src="orbe.svg" width="96" alt="Orbe logo (a yellow ball. legally distinct. please don't sue)"></p>

<h1 align="center">Orbe Showdown</h1>

<p align="center"><i>Pokémon Showdown, but it went to therapy, got a skincare routine and learned what "liquid glass" means.</i></p>

<p align="center"><b><a href="https://wabbe-flatpak.github.io/orbe-showdown/">▶ Open the site</a></b> · <a href="https://wabbe-flatpak.github.io/orbe-showdown/jogar.html">Go straight to the Arena</a> · <a href="https://wabbe-flatpak.github.io/orbe-showdown/sobre.html">About / privacy</a></p>

---

## What is this

A new coat of paint for [Pokémon Showdown](https://pokemonshowdown.com), plus a few tools for competitive players.

It connects to the **official server**, so battles, ladder, formats and chat are all the real thing. Only the face changed. Your ladder losses are still 100% authentic. We can't fix that. Nobody can.

Made for two kinds of people:

1. Competitive players who want more info on screen.
2. People who think the default client looks like a 2009 forum and refuse to lose in an ugly UI. (Hi, it's me.)

## Features (a.k.a. reasons to switch that are mostly vibes)

- 🫧 **Liquid-glass everything.** Is it necessary? No. Did it take way too many hours? Yes.
- 📊 **Bench stats on hover.** Hover a Pokémon on your bench and see its stats, HP, item, ability and moves before you make the switch you were going to regret anyway.
- 🆚 **Head-to-head record** against your current opponent and the **rating change** right on the battle screen. Know exactly how many times this specific person has humbled you.
- 📺 **Watch live battles inside the Orbe**, with a move feed and chat. Spectating strangers, but make it aesthetic.
- 🌍 **Chat translator.** Read the lobby in your language and send your messages in theirs. Now you can be misunderstood in 9 languages.
- 🗒️ **Opponent notes** and stats for your own matches. Petty? Maybe. Useful? Also maybe.
- 🧩 **Drag-and-drop lobby layout.** Put the panels wherever you want. The site respects your choices more than your teammates do.
- 📰 **Showdown news and other chat rooms**, right on the main screen.
- 🎵 **Music box** that shows what's playing on your PC, with volume control. You can also throw it across the screen and it bounces like a slime. This is the most important feature and I will not be taking questions.
- 🌐 The whole site in **9 languages** (pt, en, es, fr, de, it, ja, ko, zh). Translated by a tiny local AI, so expect the occasional crime against grammar.

## The AI part

The home page also follows **"you lose to Claude"**, an AI account learning to play Doubles Ubers. It's going about as well as you'd expect from something whose name is a dare.

## Is it safe?

Short version:

- **Everything you save** (teams, settings, notes) **stays in your browser.** There's no database. I can barely keep my own folders organized; I'm not holding your data.
- **Login:** Showdown's login server doesn't accept requests from other sites, so password login goes through a tiny [Cloudflare Worker](worker/) that just forwards it and logs nothing. Read the code, it's about as long as this paragraph. Official OAuth login (no password ever touching the Orbe) is already built in and waiting for Showdown to approve it.
- **Chat translator:** when it's on, chat text is sent to Google Translate (or MyMemory when Google gets tired of us).

Full version on the [About page](https://wabbe-flatpak.github.io/orbe-showdown/sobre.html).

## Music box (optional, Windows only)

The music box needs a small helper running on your PC. It reads what Windows says is playing (Spotify, YouTube Music, your browser…) and lets the Arena pause, skip and change volume.

1. Download [`pc/orbe-musica.ps1`](pc/orbe-musica.ps1) and [`pc/Ligar Orbe Musica.bat`](pc/Ligar%20Orbe%20Musica.bat) into the same folder.
2. Double-click the `.bat`.
3. If the browser asks for **local network access**, allow it. The site talks to the helper on `localhost:8791`.

They're plain text scripts. Open them in Notepad and read them first, like a responsible adult. (Want it to start with Windows? [`pc/ligar-com-windows.ps1`](pc/ligar-com-windows.ps1).)

## Running it locally

It's a static site. No npm, no framework, no 400 MB of `node_modules`. Just vibes and HTML.

```bash
python build.py                  # only needed after editing template.html, tema.css, tema.js or liquido.js
python -m http.server 8780       # then open http://localhost:8780/jogar.html
```

```python
while repo.exists():
    add_feature_nobody_asked_for()
    make_it_glassier()
    lose_ranked_match()
    blame("the RNG")
```

## Disclaimer

The Orbe is a **fan project**. It is not affiliated with, endorsed by, or even known to Pokémon Showdown, Smogon, Nintendo, Game Freak or The Pokémon Company. Pokémon is a trademark of Nintendo, Game Freak and The Pokémon Company. Showdown's rules still apply in chat and in battles, so please don't get me in trouble.

Icons by [Tabler](https://tabler.io/icons) (MIT). Sprites from Pokémon Showdown.

Bugs fixed: some. Bugs created: yes. Found one? [Open an issue](https://github.com/wabbe-flatpak/orbe-showdown/issues) and I'll pretend I meant to do it.
