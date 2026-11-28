//! Streams the screen of a USB-connected HarmonyOS phone as MJPEG.
//! GET http://127.0.0.1:8765/stream
//!
//! A single snapshot_display capture takes ~0.5 s on the phone, but several can run at
//! once. So the capture loop runs WORKERS captures in flight, spaced evenly in time.
//! Every finished frame replaces the one shared "latest frame" (older captures are
//! dropped), and each client always gets the newest frame, so nothing queues up.

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Condvar, Mutex};
use std::thread;
use std::time::{Duration, Instant};

const ADDR: &str = "127.0.0.1:8765";
const BOUNDARY: &str = "frame";

struct Latest {
    seq: u64,
    started: Instant,
    jpeg: Arc<Vec<u8>>,
    // stats since the last report
    frames: u64,
    latency_ms: u128,
    errors: u64,
}

struct Shared {
    latest: Mutex<Latest>,
    fresh: Condvar,
    clients: AtomicUsize,
    // when the next capture may start, and the average capture time
    sched: Mutex<(Instant, f64)>,
    hdc: String,
    workers: usize,
}

fn main() {
    let workers = env_num("WORKERS", 16).max(1);
    let shared = Arc::new(Shared {
        latest: Mutex::new(Latest {
            seq: 0,
            started: Instant::now(),
            jpeg: Arc::new(Vec::new()),
            frames: 0,
            latency_ms: 0,
            errors: 0,
        }),
        fresh: Condvar::new(),
        clients: AtomicUsize::new(0),
        sched: Mutex::new((Instant::now(), 500.0)),
        hdc: find_hdc(),
        workers,
    });
    eprintln!("hdc: {}", shared.hdc);
    wait_for_device(&shared.hdc);

    for id in 0..workers {
        let s = shared.clone();
        thread::spawn(move || capture_worker(&s, id));
    }
    let s = shared.clone();
    thread::spawn(move || report(&s));

    let listener = TcpListener::bind(ADDR).expect("bind 127.0.0.1:8765");
    eprintln!("streaming at http://{ADDR}/stream ({workers} capture workers)");
    for conn in listener.incoming().flatten() {
        let s = shared.clone();
        thread::spawn(move || {
            let _ = serve(&s, conn);
        });
    }
}

fn env_num(name: &str, default: usize) -> usize {
    std::env::var(name).ok().and_then(|v| v.parse().ok()).unwrap_or(default)
}

/// $HDC, else ./hdc/hdc (as set up in the README), else hdc on PATH.
fn find_hdc() -> String {
    if let Ok(p) = std::env::var("HDC") {
        return p;
    }
    let local = Path::new("hdc/hdc");
    if local.exists() {
        return local.canonicalize().unwrap().to_string_lossy().into_owned();
    }
    "hdc".into()
}

fn hdc(hdc: &str, args: &[&str]) -> Option<String> {
    let mut cmd = Command::new(hdc);
    if let Ok(t) = std::env::var("HDC_TARGET") {
        cmd.args(["-t", &t]);
    }
    let out = cmd.args(args).stdin(Stdio::null()).stderr(Stdio::null()).output().ok()?;
    let text = String::from_utf8_lossy(&out.stdout).into_owned();
    out.status.success().then_some(text)
}

fn device_connected(hdc_path: &str) -> bool {
    hdc(hdc_path, &["list", "targets"])
        .map(|t| t.lines().any(|l| !l.trim().is_empty() && !l.contains("[Empty]")))
        .unwrap_or(false)
}

fn wait_for_device(hdc_path: &str) {
    let mut logged = false;
    while !device_connected(hdc_path) {
        if !logged {
            eprintln!("waiting for a phone (USB debugging on, connected by cable)");
            logged = true;
        }
        thread::sleep(Duration::from_secs(1));
    }
    let list = hdc(hdc_path, &["list", "targets"]).unwrap_or_default();
    eprintln!("phone: {}", list.trim());
}

/// One capture: snapshot on the phone, pull the JPEG over USB.
/// (`hdc shell cat` is not binary safe, so the file is pulled with `file recv`.)
fn capture(hdc_path: &str, id: usize, local: &Path) -> Option<Vec<u8>> {
    let remote = format!("/data/local/tmp/hos_stream_{id}.jpeg");
    let out = hdc(hdc_path, &["shell", &format!("snapshot_display -f {remote}")])?;
    if !out.contains("success") {
        return None;
    }
    hdc(hdc_path, &["file", "recv", &remote, local.to_str()?])?;
    let jpeg = std::fs::read(local).ok()?;
    let valid = jpeg.len() > 4 && jpeg.starts_with(&[0xFF, 0xD8]) && jpeg.ends_with(&[0xFF, 0xD9]);
    valid.then_some(jpeg)
}

fn capture_worker(s: &Shared, id: usize) {
    let local: PathBuf = std::env::temp_dir().join(format!("hos_stream_{}_{id}.jpeg", std::process::id()));
    let mut failures = 0u32;
    loop {
        // Only capture while someone is watching.
        if s.clients.load(Ordering::Relaxed) == 0 {
            thread::sleep(Duration::from_millis(50));
            continue;
        }
        // Space the captures of all workers evenly over one capture time.
        let start_at = {
            let mut sched = s.sched.lock().unwrap();
            let at = sched.0.max(Instant::now());
            sched.0 = at + Duration::from_secs_f64(sched.1 / 1000.0 / s.workers as f64);
            at
        };
        thread::sleep(start_at.saturating_duration_since(Instant::now()));

        let started = Instant::now();
        match capture(&s.hdc, id, &local) {
            Some(jpeg) => {
                failures = 0;
                let took = started.elapsed();
                {
                    let mut sched = s.sched.lock().unwrap();
                    sched.1 = sched.1 * 0.9 + took.as_secs_f64() * 1000.0 * 0.1;
                }
                let mut l = s.latest.lock().unwrap();
                if started > l.started || l.seq == 0 {
                    l.seq += 1;
                    l.started = started;
                    l.jpeg = Arc::new(jpeg);
                    l.frames += 1;
                    l.latency_ms += took.as_millis();
                    s.fresh.notify_all();
                }
            }
            None => {
                failures += 1;
                s.latest.lock().unwrap().errors += 1;
                // Temporary failure: retry soon. Repeated failures: the phone is probably
                // gone (unplugged, locked out), so wait until hdc sees it again.
                if failures >= 3 && id == 0 && !device_connected(&s.hdc) {
                    eprintln!("phone disconnected");
                    wait_for_device(&s.hdc);
                }
                thread::sleep(Duration::from_millis(300 * failures.min(10) as u64));
            }
        }
    }
}

fn report(s: &Shared) {
    let every = Duration::from_secs(10);
    loop {
        thread::sleep(every);
        let mut l = s.latest.lock().unwrap();
        if l.frames > 0 || l.errors > 0 {
            let fps = l.frames as f64 / every.as_secs_f64();
            let lat = if l.frames > 0 { l.latency_ms / l.frames as u128 } else { 0 };
            eprintln!(
                "{fps:.1} fps, capture latency {lat} ms, {} KB/frame, {} errors, {} clients",
                l.jpeg.len() / 1024,
                l.errors,
                s.clients.load(Ordering::Relaxed)
            );
        }
        l.frames = 0;
        l.latency_ms = 0;
        l.errors = 0;
    }
}

struct ClientGuard<'a>(&'a AtomicUsize);
impl Drop for ClientGuard<'_> {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::Relaxed);
    }
}

fn serve(s: &Shared, mut conn: TcpStream) -> std::io::Result<()> {
    conn.set_read_timeout(Some(Duration::from_secs(5)))?;
    conn.set_write_timeout(Some(Duration::from_secs(10)))?;
    conn.set_nodelay(true)?;

    // Read the request head.
    let mut head = Vec::new();
    let mut buf = [0u8; 1024];
    while !head.windows(4).any(|w| w == b"\r\n\r\n") && head.len() < 8192 {
        let n = conn.read(&mut buf)?;
        if n == 0 {
            return Ok(());
        }
        head.extend_from_slice(&buf[..n]);
    }
    let line = String::from_utf8_lossy(&head);
    let mut parts = line.split_whitespace();
    let (method, target) = (parts.next().unwrap_or(""), parts.next().unwrap_or(""));
    if method != "GET" || target.split('?').next() != Some("/stream") {
        conn.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")?;
        return Ok(());
    }

    conn.write_all(
        format!(
            "HTTP/1.1 200 OK\r\n\
             Content-Type: multipart/x-mixed-replace; boundary={BOUNDARY}\r\n\
             Cache-Control: no-cache, no-store, must-revalidate\r\n\
             Pragma: no-cache\r\n\
             Access-Control-Allow-Origin: *\r\n\
             Connection: close\r\n\r\n\
             --{BOUNDARY}\r\n"
        )
        .as_bytes(),
    )?;

    s.clients.fetch_add(1, Ordering::Relaxed);
    let _guard = ClientGuard(&s.clients);
    let mut last = 0;
    loop {
        // Wait for a frame newer than the last one sent; frames in between are skipped.
        let jpeg = {
            let mut l = s.latest.lock().unwrap();
            while l.seq == last {
                l = s.fresh.wait(l).unwrap();
            }
            last = l.seq;
            l.jpeg.clone()
        };
        // The boundary goes right after the image, so browsers show it at once
        // instead of waiting for the next part to begin.
        conn.write_all(
            format!("Content-Type: image/jpeg\r\nContent-Length: {}\r\n\r\n", jpeg.len()).as_bytes(),
        )?;
        conn.write_all(&jpeg)?;
        conn.write_all(format!("\r\n--{BOUNDARY}\r\n").as_bytes())?;
    }
}
