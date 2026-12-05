<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- The browser talks directly to Home Assistant over its WebSocket API; only selected activity logs reach the same-origin AI server function, because HA runs on the user's local network and its token must stay on the device.
- Without a saved connection the dashboard runs on demo data from src/lib/ha-demo.ts so the design is always previewable.
- Self-hosting via Docker builds with NITRO_PRESET=node-server (see Dockerfile).
- Use the shared ha-activity classifier for device activity grouping; continuous numeric readings stay separate because their values do not represent on/off states.
- Keep device appearance and always-on preferences separate from HA connection settings; apply styles via global semantic CSS tokens so changing or clearing a connection resets neither appearance nor device behaviour.
- Select dashboard devices through the shared registry-aware selector; omit infrastructure/configuration switches, prefer covers over same-device relay switches, and keep user-selected always-on switches out of light counts and switch-off recommendations.
- Cameras use periodically refreshed Home Assistant still-image URLs restricted to its origin; never put long-lived login tokens in image URLs or attempt native RTSP playback in the browser.
- Forecasts use Home Assistant weather service responses; daily household consumption uses Recorder daily energy changes in kWh for seven completed local calendar days, so meter resets are handled by Home Assistant and missing statistics are never shown as zero.
- Consumer rankings use explicitly selected per-device energy meters and one batched Recorder query for fourteen completed local calendar days; rank the latest seven and compare with the preceding seven only when each period is complete, avoiding misleading partial totals or estimates from instantaneous power.
- Camera motion uses a selected binary sensor or a unique camera-specific motion sensor; on/off means motion/clear, while missing or disconnected data stays unknown; never infer motion from camera streaming or alarm arming.
- Activity summaries use a request-scoped server-only AI Gateway Responses helper with streamed final text, no automatic retries, bounded selected logs and runtime-only credentials; failed HA history never becomes demo activity or a claim of no changes.
