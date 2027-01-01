# Chat Exporter for Valenced

A mobile-first, user-triggered exporter for the **currently open** Discord channel or DM.

## Features

- Export the open channel or DM as JSON, HTML, or plain text.
- Choose **only my messages** or **all messages currently loaded in memory**.
- Saves files under the app's Documents directory using Valenced's native file API.
- Includes message IDs, timestamps, author names/IDs, text, and attachment URLs when available.
- No account token handling, network requests, background collection, or automatic history pagination.

## Important scope limits

This plugin intentionally exports only messages already present in the currently open conversation's client-side message store. It does not crawl every channel in a server, enumerate DMs, fetch older history, or bypass channel permissions. To export another channel, open that channel in Discord first and then open this plugin.

Valenced's documentation warns that automated message scrapers increase account risk and are not accepted in its official plugin repository. This plugin therefore requires an explicit export tap and never runs a background scraper.

## Install / build

This folder is plugin source, stored inside the existing RiverDrive repository without changing the driving game's app entrypoint or build scripts. To package it, copy this folder into the `plugins/chat-exporter/` directory of the official [Valenced plugin template](https://github.com/Valenced/valenced-plugin-template), then run the template's JS build and packaging commands.

The output file is written to the app's Documents directory. The plugin does not request or store Discord credentials.

## Formats

- **JSON** — structured archive with conversation metadata and messages.
- **HTML** — readable, self-contained transcript.
- **TXT** — plain text transcript.

Android's Storage Access Framework is a file-location/picker system, not an export format. This first version writes to Valenced's Documents directory; it does not yet open a SAF destination picker.
