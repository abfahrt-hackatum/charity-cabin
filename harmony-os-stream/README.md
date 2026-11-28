# harmony-os-stream

Streams the live screen of a USB-connected HarmonyOS phone as MJPEG.
Rust standard library only, no crates.

```html
<img src="http://127.0.0.1:8765/stream" />
```

`GET /stream` is the only endpoint (`multipart/x-mixed-replace`, CORS open). Anything else returns 404.

## Setup

1. Turn on USB debugging on the phone and connect it by cable.
2. Get `hdc` from the official OpenHarmony SDK. You only need the `toolchains` package, not DevEco Studio.
   These commands pick the archive that matches your Mac:

   ```bash
   [ "$(uname -m)" = arm64 ] && PKG=L2-SDK-MAC-M1-PUBLIC.tar.gz || PKG=ohos-sdk-mac-public.tar.gz
   curl -O https://repo.huaweicloud.com/openharmony/os/6.0-Release/$PKG
   curl -s https://repo.huaweicloud.com/openharmony/os/6.0-Release/$PKG.sha256; shasum -a 256 $PKG
   tar -xzf $PKG --include '*toolchains-darwin*' && unzip -q sdk/packages/ohos-sdk/darwin/toolchains-*.zip
   mkdir -p hdc && cp toolchains/hdc toolchains/libusb_shared.dylib hdc/ && xattr -cr hdc
   hdc/hdc list targets   # should list the phone
   ```

   The archive is about 1.3 GB. Only `hdc` and `libusb_shared.dylib` are kept.

3. Build and run from this folder:

   ```bash
   cargo build --release && ./target/release/harmony-os-stream
   ```

   The server looks for hdc in `$HDC`, then `./hdc/hdc`, then on `PATH`.
   Optional settings: `WORKERS` (captures in flight, default 16) and `HDC_TARGET` (device serial, when more than one phone is connected).

## How it works

Each frame comes from `snapshot_display -f` on the phone, and the file is pulled with
`hdc file recv`. `hdc shell cat` is not binary safe, so it can't be used for this.
A single capture takes about 0.5 s on the phone, but captures can run in parallel.
So one capture loop keeps `WORKERS` captures in flight, spaced evenly over one capture time.
Each finished frame replaces the shared latest frame, and a capture that started before
the current frame is dropped. Every client waits for the next new frame and gets only the
newest one, so no backlog builds up. Captures only run while a client is connected.

Recovery: a failed capture is retried with a growing delay. When several fail in a row and
`hdc list targets` no longer shows the phone, the loop waits until the phone is back.
If the hdc server dies, the next hdc call restarts it.

## Measured performance

Tested on 28 Nov 2026: a MacBook (Apple silicon, macOS 27.2), with the phone on USB
(serial 62T0225C25025144, 1280 × 2832 screen, frames about 190 to 350 KB).

| Workers | Stream fps | Capture latency (start of snapshot to frame ready) |
| ------- | ---------- | -------------------------------------------------- |
| 1       | 1.7        | 0.58 s                                             |
| 4       | 7.3        | not logged                                         |
| 10      | 12.6 to 16.6 | 0.49 s                                           |
| 16 (default) | 17.8 to 19.9 | 0.55 s                                     |
| 20      | 16.3       | 0.67 s                                             |
| 24      | 15.5       | 0.81 s                                             |

- **Glass to browser:** a swipe injected with `uitest` shows up in the HTTP stream after
  0.29 to 1.0 s (median 0.54 s). This includes uitest's own start-up time.
- **Two clients** got the same frames from the one capture loop, at 13.6 fps each while swipes were running.
- **Recovery:** after the hdc server was killed mid-stream, there were 13 failed captures and the longest gap between frames was 0.8 s. Streaming then continued at full rate.
- **Stability:** 150 s continuous stream with a swipe every 10 s: 2,680 frames, 17.9 fps on average, all valid, 0 capture errors. Median gap between frames 48 ms, p95 136 ms, max 570 ms. Capture latency stayed at 0.55 to 0.61 s. The server used 4.7 MB of memory.
- Every frame received during testing was a valid JPEG (starts with `FFD8`, ends with `FFD9`).
