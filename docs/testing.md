# Checks and testing

What the automated and manual checks cover. Moved here from the README; the wording is unchanged.

```sh
npm test
npm run lint
npm run build
npm run test:browser
```

Unit tests cover answer matching, accents, sentence alternatives, review intervals, history pagination, streak rules and queue failure/reload/account isolation. The optional browser check uses an installed Chrome through CDP, with a fresh temporary profile and fictional demo data. On Windows it locates the normal Chrome installation; set `HEJHOLA_CHROME` to another executable path if needed. It checks all main routes, a completed practice round, corrections, word editing/import, preference persistence and widths of 1440, 390 and 320 pixels. Screenshots are written to a temporary folder.

With Playwright and Chrome available, `node scripts/check-learning.cjs`, `node scripts/check-speaking.cjs es` and `node scripts/check-speaking.cjs sv` and `node scripts/check-interpreter.cjs` run the focused reading and voice regression checks. Set `PLAYWRIGHT_MODULE` to an existing Playwright module directory if it is not locally installed. They use fictional demo data or mocked account requests and loopback audio, not production user writes or paid calls. The reading check also accepts a deployed origin as its first argument, always in demo mode.

The local upgrade was also checked with intercepted Supabase requests to simulate failed reads, failed deletes and unsynced rounds. Reading/saved-word browser checks cover accepted alternatives, source context, preserving an explicit collection Off setting, resume after navigation, completion and XP after reload, and both reading languages. Speaking browser checks use loopback WebRTC to cover denied mic access, connection recovery, all four modes in both languages, End/timeout/navigation cleanup, wake lock, recap translation and phrase saving. Free-conversation checks include staying connected past three minutes, automatic closing at ten minutes, selecting arbitrary-topic phrases, recovery from a failed translation and finding saved phrases after reload. Database checks run as an authenticated account inside a rolled-back transaction. Live OpenAI calls have verified opening audio and responses to text learner turns; this does not replace testing microphone recognition or conversational pacing on a real phone.
