# Changelog

## 0.7.7 — Startup recovery

- Show Kazz and the chat-input action as soon as a roleplay opens. Use Lumiverse’s frontend UUID helper when available and keep the authenticated backend path for earlier compatible builds.
- Retry missed startup requests and offer **Reconnect** after a timeout. Show setup guidance for an unavailable UUID helper or denied UI Panels permission.
- Reduce the bundled artwork download using full-resolution WebP copies. Original PNGs remain in the repository.

## 0.7.6 — Lumiverse UUID helper migration

- Use the public asynchronous `spindle.uuid.v4()` API for new conversation, Undo, Notebook, Gallery, swipe-merge, title-history, timeline and future-event IDs. Keep all previously saved IDs unchanged.
- Bootstrap the browser’s client identity through the authenticated per-document backend route. Derive binding/request correlation tags from that host UUID and a local counter; remove browser UUID/random-byte generation. Startup works without browser crypto ID APIs on LAN HTTP.
- Validate helper availability through `uuid-v1`, validate returned UUIDs, and report host/transport failures clearly. Guard saved state against cancellation during asynchronous UUID allocation. SHA-256 content fingerprints remain unchanged.
- Require Lumiverse 1.3.0+ with `uuid-v1` (currently staging), and update the development SDK to 0.6.79. No new runtime dependencies or permissions. Older Lumiverse installations should remain on KazzWare 0.7.5 until the host helper is available.
- Update regression tests, bundles, deterministic preview and compatibility documentation.

## 0.7.5 — Full peeker artwork and widget style selection

- Fix the peeker’s oversized image being clipped inside a 64×84 box. Fit the complete original 1254×1254 PNG within a square widget, use smooth browser image rendering, and remove the crop/translation. Hair, hands and tail remain visible at both edges; only the artwork is mirrored on the left.
- Replace the mobile-only toggle with Auto / Peeking / Floating in Settings. Either pose works on any screen; Auto follows screen width. Migrate the old disabled-mobile-peeker preference to Floating, and keep enabled/default installations on Auto.
- Apply the size slider to both poses, redock safely after size changes, and preserve independent floating/peeking positions. Keep dragging, opening, commentary anchoring and widget reset behavior.
- Rebuild bundles and sample preview; add style, migration, resize and position regressions. No new assets, dependencies or permissions.

## 0.7.4 — Conversational reply length

- Add Reply length beside Send in Chat: Brief (40 words), Chat (80, default), Detailed (200), No cap, and custom values up to 2,000 words. Keep the unsent draft when saving. The same per-roleplay setting is available in Configuration; existing history stays intact.
- Prompt Kazz for casual back-and-forth and enforce the word cap on streamed and saved answer dialogue, with a label when shortened. Use Unicode word boundaries. Message edits, summaries, lorebooks and tool arguments keep their existing requirements.
- Keep the output-token ceiling independent and forwarded on every model call. Recognize the Responses API’s max_output_tokens and case variants when a response is cut short; explain that reasoning and JSON also use the output budget. Reject incomplete replies as before; completed tool changes remain saved.
- Rebuild bundles and preview; cover settings migration, strict word limits, streaming, tool exemptions, provider finish reasons and the quick control. No new dependencies or permissions.

## 0.7.3 — Saved Kazz chats and streaming

- Rework Chat around Kazz leaning directly on Your direct line. Use a small + for a fresh chat and an ellipsis with Manage chats and Clear history. New chats archive the previous conversation; reopening restores it. Clearing the current conversation and deleting a saved one require separate confirmations.
- Migrate existing Kazz history in place. Keep up to 50 saved conversations per roleplay, with no automatic archive deletion. Keep each conversation's existing 100-turn retention (latest 50 displayed); only active dialogue enters model context. Routine views send archive metadata without message bodies. Stale conversation IDs cannot submit into another conversation.
- Stream reader-facing answer text through the existing authenticated channel. Show animated typing dots in Chat and beside the widget when the menu is closed. Keep tool actions private, escape displayed text, and discard incomplete/failed reply previews. Completed tool changes and their Undo records remain.
- Add a per-roleplay output-token cutoff in Settings (256–32,768; default 8,192), used for Chat and as an upper bound on task-specific generation budgets. Provider limits still apply.
- Add Reset widget position in Settings, preserving mobile peeking and saved chat data. The reported missing desktop widget was resolved by updating the affected installation.
- Rebuild bundles and deterministic preview, expand persistence/streaming/UI regressions, and update docs. No new permissions or dependencies.

## 0.7.2 — Kazz voice and noncanonical commentary

- Add the owner's full personality paragraph to the shared system prompt: obsessive archivist, shameless shipper, vulgar supporter, internet-rot dialogue and kaomoji. Replace the older voice description that prohibited insulting the user.
- Scope the voice to Kazz's own dialogue and reader-facing reactions. Shipping and speculation remain opinions; commentary cannot establish story facts, motives, discoveries, Operator awareness or future outcomes. Preserve source voice in edits/merges, factual continuity records and strict tool formats.
- Keep the existing widget-commentary length limit, task authorization and language behavior. Rebuild the backend; no settings migration, dependency or permission changes.

## 0.7.1 — Notched polarized-glass interface

- Give Home buttons the shallow top notch, small beveled corners and straight sides of the supplied Flashlight/Maps reference. Use cool off-black polarized glass, a fine red outline and a faint idle halo across all nine destinations.
- Sweep a glass reflection across hovered, focused or pressed controls. Brighten the edge on interaction; retain a separate keyboard focus ring and disable motion when reduced motion is requested. Keep navigation immediate.
- Arrange the buttons in an asymmetric fan around the original Kazz artwork, following the owner's sketch: mild tilts at the top, stronger outward angles and inward positions below, and Commentary at the foot. Tilt the Home header and window controls, while tool headers stay level. Preserve the 400×550 maximum Home footprint and separate touch targets.
- Add local live date/time on Home, keep the active chat name in tool headers and keep the connection shortcut visible after setup. Carry the same glass treatment onto the header, shortcut and status strip.
- Keep readable tool surfaces, drag handles, mobile peeking, transparent gaps and short-viewport scrolling. Use local SVG/CSS only, with no new image downloads, dependencies, permissions or storage changes. Rebuild the tracked frontend and sample preview; retain all existing behavior tests.

## 0.7.0 — Compact glass UI and mobile peeker

- Replace the large, text-heavy home tiles with nine compact icon-and-label buttons around Kazz. Use charcoal/silver smoked glass, red hover/focus/press glow and readable work surfaces. Keep transparent gaps and a scroll-free home at checked portrait phone sizes.
- Put Commentary, Chat names and Swipes directly on Home. Give automation controls styled switches, sliders and segmented choices; keep connection/setup preferences in Settings.
- Add commentary frequency (every 1–50 unique new messages/swipes), bubble sizes and duration (3–120 seconds or Until closed). Defaults preserve existing behavior. Skipped events retain the current bubble; duplicate events never advance the counter or trigger another provider call.
- Use the supplied peeking pose as a smaller mobile launcher that docks to either edge when released. Preserve desktop placement separately, keep menu anchoring, and offer the round phone launcher in Settings. Add the supplied cover art as the input-bar icon.
- Migrate existing settings within storage version 1; add no permissions or dependencies. Extend deterministic coverage, rebuild tracked bundles and update the interactive preview.

## 0.6.0 — Swipes, titles, Summary+ and future beats

- Add the Editor swipe merger: inspect alternate replies, choose two or more, and provide optional direction. Append a new active swipe without removing originals. Keep ten durable, conflict-aware merge Undo records.
- Add per-chat automatic naming, off by default, with a 10–50 new-message interval, manual naming and ten title Undo records. Duplicate events, swipes and edits do not advance the title counter.
- Add Summary+: editable message-level summaries with in-story dates, times, locations and people; a scrollable timeline; native-source navigation; manual ten-message backfill; separate default-off automatic capture and prompt-injection controls. Preserve manual notes for unchanged sources and cache alternate notes for revisited swipes.
- Add Spoilers ahead to the future end of the timeline. Store optional message thresholds, assess whether one beat fits the scene, and inject ready intentions separately from established facts. Events can be paused, edited, deleted or marked fulfilled. Earlier history edits and newer assistant replies invalidate old readiness.
- Add the public `interceptor` permission for optional prompt context. The read-only hook scopes access to the authenticated chat/user, excludes stale notes and rejected/future history during regeneration, skips quiet calls, and makes no provider calls. No new runtime dependencies.
- Extend deterministic backend/frontend regression coverage and the interactive preview. Preserve existing immediate editing/Undo, selection timing, floating placement and commentary.

## 0.5.0 — Selection timing, widget placement and commentary

- Native highlight controls now wait until pointer release and 160 ms of selection stability. Keyboard/mobile handle changes restart the delay; cancelled gestures and chat changes retire pending prompts.
- Fresh menu openings anchor beside the current mascot position and clamp to the viewport. Retain extension-driven coordinates across host resize/show updates, and skip redundant mascot resizing during menu renders.
- Add per-chat opt-in commentary in Settings (off for new and existing chats). Completed messages and unseen swipes produce one brief, plain-text Kazz aside beside his closed widget. The bubble follows dragging, dismisses with × and expires after 14 seconds; no menu is opened or roleplay text written.
- Bound commentary to 18 words / 160 Unicode characters. Check the current message/swipe before and after generation, deduplicate provider calls across host events/tabs, and cancel pending commentary when disabled or changing chat. Quiet calls and Kazz's edits do not recursively trigger commentary.
- Extend the local preview with a Sample swipe button. No new permissions or dependencies; existing chat state migrates within storage version 1.



## 0.4.0 · 2026-10-27

- Scale the open companion composition to 80%. Keep it floating on phones instead of forcing fullscreen.
- Own mouse/touch dragging with pointer capture, a movement threshold and click suppression. Disable native mascot-image dragging; support the title and large artwork as menu drag handles, plus arrow-key movement.
- Remove the source-text textarea and recent-message dropdown. Highlight native chat prose to open a compact direction prompt with immediate selection-only editing, Undo, More options and Close.
- Preserve exact source/swipe snapshots across focus changes. Literal unique highlights and browser whitespace normalization are supported; ambiguous or formatting-altered highlights fail closed. Chat changes, dismissal and late replies cannot restore a stale prompt.
- Add collapsible Peanut Gallery entries beneath their triggering native messages through Spindle's replayable injection API. Likes/comments stay in the existing sandbox and storage; pausing hides entries without deleting saved pages.
- Pin the automatic Gallery context and attachment to the triggering reply before generation, including when newer replies arrive mid-call. Manual Fresh drama anchors to the latest message at generation start.
- Keep existing permissions and storage format. Rebuild both tracked bundles; update the sample preview and regression coverage.

## 0.3.0 — 2026-10-26

Replace the outer window with a transparent companion composition based on the owner’s sketches: Kazz in the center, a speech bubble, separate crooked action tiles, and a quick input strip. Chat puts the leaning pose above the input and floating dialogue strips. Add the four new unmodified PNGs; use the curled pose for the launcher and hide the duplicate launcher while the menu is open. Scope click-through styling to this panel’s host wrappers.

Follow view chooses the mounted native message closest to the reading line after scrolling settles, respecting clipped scroll containers. Manual picks, source selection and edit directions pin the target. Pick from chat temporarily tucks the menu away and consumes the chosen native click. Keep the recent-message list and Send to Kazz action. Clear stale targets, suppress late selection replies, lock changes while a job runs, and remove markers/listeners on teardown.

Expand the isolated preview with a scrollable sample native chat and add regression coverage for scrolling, pinning, native picks, cancellation, delayed replies, chat switches and clipped/virtualized messages. No permissions, backend behavior, stored-data format or runtime dependencies change.

## 0.2.0 — 2026-10-24

Rebuild the UI around Kazz's friendly-malware persona: a chrome utility frame, red warning labels, oversized condensed type, crooked shortcut windows, ice-blue and off-white stickers, a larger mascot illustration, and a labeled floating Kazz. Restyle every tool and all three fandom layouts. Keep all seven navigation buttons visible, reset scrolling when changing tabs, and retain mobile fullscreen behavior, keyboard focus indicators, and reduced-motion support.

Bundle Barlow Condensed with its SIL Open Font License; no external font requests. Include a self-contained interactive preview using the shipped frontend with sample data and no AI/Lumiverse connection.

Fix Peanut Gallery comment posting in Lumiverse's scripts-only sandbox: the Post comment button now calls the trusted message bridge directly instead of relying on blocked native form submission. Existing immediate edits, Undo, HTTP startup support, permissions, and stored data remain compatible.

## 0.1.1 — 2026-10-24

Fix frontend startup when Lumiverse is opened through a plain HTTP network address. Version 0.1.0 called the secure-context-only `crypto.randomUUID()` before registering the mascot, menu, or message action. Frontend correlation IDs now use `crypto.getRandomValues()`, which is available over HTTP. No permissions or stored data change.

The frontend regression harness now uses browser crypto instead of Bun's crypto. A new test explicitly removes `randomUUID`, reproduces the original crash, and verifies startup, mascot/menu interaction, message selection, request IDs, chat switching, and teardown after the fix. Rebuilt the shipped frontend and updated installation instructions to use `main`.

## 0.1.0 — 2026-10-24

First alpha: chat-bound floating Kazz mascot and responsive menu; immediate message reform and exact selection editing; persistent conflict-aware Undo; configurable literal de-slop checks and coherent model rewriting; a separate assistant conversation with bounded tools; full-chat summaries and new attached lorebooks; opt-in fictional fandom pages with persistent likes/comments; explicit connection selection; cancellation and stale-result isolation; prebuilt bundles and automated regression checks.

This release has local contract-test and scanner coverage. Live Lumiverse/provider/device validation remains pending.
