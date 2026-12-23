<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo.svg" height="56" alt="WP LIFE">
</picture>
</h1>

[Türkçe](README.tr.md)

A Chrome extension that adds several accounts, voice notes to text, tasks and a chat lock to WhatsApp Web. The AI tools run on your own computer. The interface is in English and Turkish.

<p>
  <img src="docs/today-en.png" width="270" alt="Today panel with chats waiting for a reply">
  <img src="docs/tasks-en.png" width="270" alt="Tasks panel with a calendar">
  <img src="docs/chat-en.png" width="270" alt="Chat panel with notes and AI tools">
</p>

> WP LIFE is an independent project. It is not made by, or connected to, WhatsApp or Meta. WhatsApp does not support third-party extensions, so use it at your own risk. It has nothing to do with WordPress.

## What it does

- **Accounts:** open as many WhatsApp accounts as you like, each in its own tab with its own sign-in.
- **Voice and text:** turn voice notes into text, dictate, fix spelling, translate, get reply suggestions and summarise a chat.
- **Lock and privacy:** lock single chats or the whole screen, blur messages, and set quiet hours.
- **Every day:** tasks with a calendar, chats waiting for a reply, notes on a chat, quick replies, search, PDF export, and writing to a number without saving it.
- **You press send:** scheduled messages and suggestions are placed in the message box. Nothing is sent for you.

## Install

**Windows:** [download the installer](https://github.com/ruacoronal/wp-life/releases/latest/download/wp-life-install.cmd) and run it. It downloads the latest version to a folder in your user directory, opens Chrome, copies what you need to paste and tells you where to click. Run it again to update. The file is not signed, so Windows may warn you about it; it is [short and readable](install.cmd).

**Mac, Linux or by hand:**

1. [Download the zip](https://github.com/ruacoronal/wp-life/releases/latest/download/wp-life.zip) and unzip it to a folder you will keep.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.
4. Open web.whatsapp.com. The WP LIFE bar is at the top.

Chrome only allows one-click installs from the Chrome Web Store, and WP LIFE is not listed there yet.

Chrome 125 or later is required. The language follows your browser and can be changed in **Settings**. The AI models download on first use, after you agree: 564 MB for voice and 3.1 GB for the text tools. Text tools need a graphics card with WebGPU. Without one, voice notes use a smaller, less accurate model (77 MB).

## Status

The account separation is tested on WhatsApp's real sign-in page. The chat tools are tested on a mock page, so a WhatsApp update can break them. If a chat tool stops working, the file to look at is `cekirdek/kopru.js`. Please open an issue.

## Development

There is no build step. Edit the files, then reload the extension and the WhatsApp tab.

```sh
npm install
npx playwright install chromium
npm test            # headless, against a mock WhatsApp page
npm run test:live   # account separation on the real sign-in page
npm run zip         # dist/wp-life-<version>.zip
npm run assets      # regenerate icons, logo, fonts and libraries
```

Names in the code are Turkish. The main folders:

| Folder | Role |
|---|---|
| `cekirdek/` | Account separation, and the bridge to WhatsApp's own modules |
| `arayuz/` | The bar, the side panel, message tools and the lock |
| `motor/` | Runs the AI models in an offscreen page |
| `kitaplik/` | Transformers.js and ONNX Runtime Web |
| `arka.js` | Storage, tabs and reminders |

## License

[MIT](LICENSE). Fonts, icons and libraries have their own licenses, listed in [THIRD_PARTY.md](THIRD_PARTY.md). See also [PRIVACY.md](PRIVACY.md).
