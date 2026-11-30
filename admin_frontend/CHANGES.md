# What changed in this pass

Frontend only — the backend zip was not modified. Everything below was found by
reading the actual backend source (controllers/routes) and the API doc, not guessed.

## Fixed (frontend bugs, confirmed against backend behavior)

1. **Room status / dashboard counts stuck on "Available" after check-in (Issues 1-4).**
   The backend already sets `Room.status` to `occupied`/`available` correctly inside
   `checkIn`/`checkOut`/`transferRoom` (`stayController.js`) — that was never broken.
   The bug was that `checkinGuest` / `checkoutGuest` / `transferGuestRoom` in
   `staysSlice.js` only re-fetched active guests afterwards, never `floors` — which is
   what the Dashboard cards and Room Status table are built from. Fixed by refetching
   floors alongside active guests on every check-in/check-out/transfer.

2. **Nothing updated live (Issues 7, 13).** The backend's Socket.IO layer
   (`src/socket/index.js`) is exported but `initSocket()` is never called anywhere in
   `app.js`/`server.js`, so `emitRoomUpdate`/`emitGlobalUpdate` are silent no-ops today.
   Added a `useLiveSync` hook (polls floors/active guests/unread count/loaded device
   rooms every 7s) wired at the `Layout` level so it's active on every admin screen —
   plus a Socket.IO client listener as a free upgrade path if the backend socket layer
   ever does get initialized (`src/lib/socket.js`).

3. **Temporary frontend password gate on the Configuration page.** `PhysicalStructure`
   had a client-only password check (`VITE_SPACES_UNLOCK_PASSWORD || 'change-me'`)
   gating the whole structure editor — a fake permission layer on top of the real one
   (JWT + `adminAuth` middleware on every `/api/admin/*` route). Removed; admin access
   is governed entirely by the backend now, per "Admin Dashboard must never disable
   controls."

4. **Provider management (Issue 8: "Assign providers") was fully built but unreachable.**
   `ProviderManager.jsx` existed with full CRUD/reconnect/reinitialize/auto-discover UI
   but was never imported into any page. Wired it in as a third tab on the Spaces page.
   While wiring it in, also fixed: an import of a function name that didn't exist
   (`reinitializeProviders` vs. the real export `reinitializeAllProviders` — would have
   thrown at click time), `Button variant="outline"` (not a supported variant, so those
   buttons rendered unstyled), and a `ConfirmDialog` prop mismatch (`description` vs.
   the component's actual `message` prop, which rendered a blank confirmation dialog).

## Fixed in a follow-up pass (post-delivery bug reports)

5. **`ProviderManager.jsx` crashed on open (`Cannot read properties of undefined
   (reading 'length')`).** The `providers` slice's state key is `data` (see
   `initialState = { data: [], ... }` in `providersSlice.js`), but the component read
   `state.providers.providers` — `undefined`, so `.length` threw. Fixed the destructure
   to `const { data: providers, isLoading } = useSelector((state) => state.providers)`.
   `PhysicalStructure/index.jsx` already read this correctly (`state.providers.data`) —
   only `ProviderManager.jsx` had the wrong key, since that's the file that was rewired
   in this pass.
6. **Same bug, different field, in `DeviceEditor.jsx`.** It read
   `state.providers.discoveredDevices`, but the actual field is `discovered`. This
   would have crashed the same way (`Cannot read properties of undefined`) the moment
   an admin picked a provider while adding/editing a device — not something that had
   been reported yet, but the same root cause, found while checking every other
   `state.providers.*` usage in the app after the ProviderManager crash. Fixed.
7. **Redux "selector returned a different result" warning.** `useLiveSync`'s selector
   did `Object.keys(state.devices.byRoom)` inside `useSelector`, which returns a new
   array reference on every store update regardless of whether `byRoom` actually
   changed. Fixed by selecting the stable `byRoom` object itself and computing
   `Object.keys()` outside the selector.


You asked me not to change the backend, so these are flagged rather than patched.
None of them are frontend bugs — the frontend code calling them is already correct.

- **`GET/POST/PUT/DELETE /api/admin/notifications/*` and `/api/admin/providers/*` are
  documented in the API doc and the frontend already calls them correctly, but they are
  not mounted anywhere in the running app.** `src/controllers/admin/NotificationController.js`
  and `src/controllers/admin/ProviderController.js` are fully implemented, but there's no
  `notificationRoutes.js`/`providerRoutes.js`, and `app.js` only mounts `authRoutes`,
  `adminRoutes`, `guestRoutes`, `experienceRoutes`. Until these are wired up, the
  Notifications page and the new Providers tab will get 404s. The fix is small (two
  route files + two lines in `app.js`) — happy to do it if you lift the "don't touch
  backend" constraint for just those two files.
- **`PUT /api/admin/sections/:id` (edit section) is missing from `adminRoutes.js`** —
  only create/list/delete are wired. `sectionsSlice.editSection` will 404 until it's added.
- **Issues 10 (Scheduler), 11 (Automation Rules), 12 (Command History) have no backend
  support at all.** I checked every route/controller — the only scheduling code that
  exists is three internal cron jobs (health check, device sync, notification cleanup)
  with no admin-facing CRUD, no persistence table, and no command/audit log exposed via
  API. There's nothing for a frontend to call. Building UI for these would either be
  non-functional or a client-only fake (localStorage), which isn't "using backend as the
  single source of truth" — so I left them out rather than fake them. These need new
  backend endpoints/tables (and ideally BullMQ/node-cron-backed persistence, an
  automation-rule engine, and a command-log table) before a real frontend can be built.
- **Package.json `start` script boots the legacy MQTT-only `server.js`, not
  `src/app.js`** (the app with all the Sequelize-backed admin/guest routes), and nothing
  ever calls `initSocket()`. If that's not how you actually run it in your environment,
  ignore this; if it is, none of the documented `/api/admin/*` endpoints are reachable
  until that's pointed at `src/app.js` with a proper `httpServer.listen()` + `initSocket()`.
