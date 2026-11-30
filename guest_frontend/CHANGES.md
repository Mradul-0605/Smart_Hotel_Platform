# Guest app — what's real, what needs testing, what's intentionally left alone

This app was a pure UI shell before this pass: every screen ran on hardcoded
mock data, `api/auth.js` was an empty file, the login screen was empty, and
there was no auth gate at all (it went straight to the main tabs). None of
this was "broken" exactly — it just hadn't been connected to the backend yet.

## Now real (calls your actual backend)

- **Auth**: phone (+name for new guests) → OTP → verify → JWT stored in
  AsyncStorage and sent on every request. Session is restored on app launch
  so a returning guest doesn't have to log in every time.
- **Demo OTP display**: the OTP request/verify screens show the `debug_otp`
  field your backend already returns in development mode, so you can log in
  without wiring up a real SMS provider.
- **Room/session data**: guest profile, active-stay info, and this guest's
  room layout (sections + devices) all come from `/api/guest/session` and
  `/api/guest/layout` — which the backend already scopes strictly to the
  guest's own active stay server-side, so there's no way for the app to show
  or control another room's devices even if it tried.
- **Experiences**: fetched from `/api/guest/experiences` and executed via
  `/api/guest/experiences/:id/execute`.
- **Device control — on/off, temperature, curtain position**: these map to
  explicit, unambiguous cases in the backend's control handler
  (`turn_on`/`turn_off`/`set_temperature`/`set_position`), so they're wired
  end-to-end with optimistic UI updates that roll back on failure.
- **Live updates**: no socket layer to hook into on the backend (same
  situation as the admin app), so this polls every 8s (`LIVE_SYNC_INTERVAL_MS`
  in `src/constants/app.js`) instead.

## Deliberately NOT wired to a real command (left local-only)

**Fan speed, TV volume, and music play/pause/volume.** The backend's device
control handler only has explicit cases for turn_on/off, set_brightness,
set_temperature, and set_position — anything else falls through to a raw
`"domain.service"` Home Assistant call. Guessing the right service name for
each of these without seeing your actual HA entity setup risks silently
sending a command that does the wrong thing to real hardware. These stay as
local UI-only state changes for now. Once you know the real entity/service
names for these devices, wiring each one is a one-line change (there's a
comment marking exactly where in `SpaceDetailScreen.jsx` and `HomeScreen.jsx`).

## A mapping I had to guess at — check this against your real devices

The backend's device categories (`light`, `switch`, `fan`, `cover`,
`climate`, `outlet`, `media_player`) don't map 1:1 to this app's fixed card
types (lighting/climate/fan/curtain/tv/music). `media_player` covers both TV
and music with no reliable way to tell them apart, so `deviceSlice.js`
guesses by device name (contains "tv" → TV card, else → music card). If a
hotel's device names don't include "tv", override the one `mapCategory`
function in `src/store/slices/deviceSlice.js` — nothing else needs to change.

Similarly, `mapState()` in the same file guesses at Home Assistant's
attribute names (`current_temperature`, `current_position`, `volume_level`,
etc.) for populating each card. HA entities vary here — this covers the
common shapes defensively, but **this needs to be checked against your real
device states once you can test against live hardware**, which I can't do
from here.

## Honest limitation

I can't run, build, or test a React Native/Expo app in this environment —
no simulator, no device, no Metro bundler. Everything above was written
carefully against the actual backend contracts (verified by reading the
real controller code, not guessed), and syntax-checked, but it has **not**
been run. Please test on a simulator/device before treating this as final.
