# Ankihon Core

[![GPLv3 License](https://img.shields.io/badge/License-GPL%20v3-yellow.svg)](https://opensource.org/licenses/)
[![Language TypeScript](https://img.shields.io/badge/Language-typescript-blue)](https://www.typescriptlang.org/)
[![Framework Next.js](https://img.shields.io/badge/Framework-next.js-black)](https://nextjs.org/)
[![PWA](https://img.shields.io/badge/App-pwa-blue)](https://developer.mozilla.org/docs/Web/Progressive_web_apps)

Japanese flashcards on top of Anki: add a word and its meaning, then review it as a flip card. Anki stays the backend, through AnkiConnect.

**Open it:** https://add-le.github.io/ankihon-core/

## Features

- Creates its own deck and note type in Anki the first time you open the app pages; a note type you already have is kept as it is
- Add a card: type the Japanese word or its English meaning, and the other side and the reading (kana) are filled in from Google Translate. Check them, edit them, save
- Shows Anki's error when a card cannot be added, for example a duplicate
- Review the due cards, then the new ones: learning cards, then reviews, then new cards, the most due first. All new cards are shown: Anki's daily limit for new cards does not apply
- Turn a card over with a tap, a click or Space. Answer Again or Good with the buttons, the keys 1 / 2 or ← / →, or by dragging the card left or right (touch or mouse). Answers go to Anki's scheduler
- Hear the word with a Japanese voice (Web Speech API) when the device has one
- Settings for the AnkiConnect address and API key, saved in the browser
- When Anki cannot be reached, a screen says what to check, with a Retry button
- Progressive web app (web app manifest), static export hosted on GitHub Pages
- Styled with Tailwind CSS and Ankihon Kohaku, my own Stencil design system

Translation uses the endpoint of Google's dictionary browser extension, which needs no key but is not an official API: it can fail or change. Errors are shown and the fields stay editable. The reading is a suggestion: Google writes long vowels with macrons (Tōkyō), and ō can be おう or おお.

## Installation

1. Install [Anki](https://apps.ankiweb.net/) and its [AnkiConnect](https://ankiweb.net/shared/info/2055492159) add-on.
2. Allow the app's address in AnkiConnect's settings (Tools → Add-ons → AnkiConnect → Config), then restart Anki:

```json
  "webCorsOriginList": ["http://localhost", "http://localhost:3000", "https://add-le.github.io"]
```

   Anki may also ask you to allow a new address when the app connects.

3. Run it locally. Ankihon Kohaku is installed from GitHub Packages, which needs a GitHub token with `read:packages` that can read the package:

```bash
  echo "@add-le:registry=https://npm.pkg.github.com" >> ~/.npmrc
  echo "//npm.pkg.github.com/:_authToken=<token>" >> ~/.npmrc
  bun install
  bun dev
```

   The app is then at http://localhost:3000/.

4. Or build the static site and serve it under the same path as GitHub Pages:

```bash
  bun run build
  bun run start
```

   The app is then at http://localhost:3000/ankihon-core/.

## Usage

Keep Anki running, then open the app.

- **Add a card** with the + button. Type the Japanese or the English, wait a second for the other fields, check the reading, then save.
- **Learn** on the first page: tap the card or press Space to see the answer, then answer Again (1, ←, swipe left) or Good (2, →, swipe right).
- **Settings** (gear icon): the AnkiConnect address (default `http://localhost:8765`) and the API key, if you set `apiKey` in AnkiConnect.

From a phone, with Anki on a computer of the same network: browsers may block a page served over https, like GitHub Pages, from calling an http address other than localhost. So serve the app from the computer:

1. In AnkiConnect's settings, set `"webBindAddress": "0.0.0.0"` and add the app's address to `webCorsOriginList`, e.g. `"http://192.168.1.20:3000"`. Restart Anki.
2. On the computer: `bun run build`, then `bun run start` (it listens on the whole network).
3. On the phone, open `http://192.168.1.20:3000/ankihon-core/` and set the AnkiConnect address to `http://192.168.1.20:8765` in Settings.

## Authors

- [@add-le](https://github.com/add-le)

## License

[GPL v3](https://github.com/add-le/ankihon-core/blob/master/LICENSE)

Images credited to Freepik in the app are under Freepik's license, not the GPL.
