"""Local browser CPU/RAM profiler for the trainer. Development only.

Run in a clean Chromium/Edge profile, serving public/ on loopback. No telemetry.
Install: python -m pip install playwright psutil
         python -m playwright install chromium
Example: python tools/profile_browser.py --channel msedge --headed --cycles 20
Optional psutil measures browser process RSS and, where available, private bytes.
"""
import argparse
import json
import math
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

try:
    import psutil
except ImportError:
    psutil = None

ROOT = Path(__file__).resolve().parents[1]
MIB = 1024 ** 2
DURATION_KEYS = (
    "TaskDuration", "ScriptDuration", "LayoutDuration", "RecalcStyleDuration",
    "LayoutCount", "RecalcStyleCount",
)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def parse_args():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--channel", choices=["msedge", "chrome"],
                   help="Use installed Edge/Chrome; otherwise use Playwright Chromium")
    p.add_argument("--executable", help="Optional explicit browser executable")
    p.add_argument("--headed", action="store_true",
                   help="Show browser, recommended for Windows GPU/speech profiling")
    p.add_argument("--width", type=int, default=1366)
    p.add_argument("--height", type=int, default=768)
    p.add_argument("--dpr", type=float, default=1.0)
    p.add_argument("--cycles", type=int, default=20,
                   help="Number of full playable-chapter replays after warmup")
    p.add_argument("--idle", type=float, default=15, help="Seconds per idle sample")
    p.add_argument("--speech", action="store_true", help="Also sample local narration")
    p.add_argument("--output", type=Path, help="Optional JSON report path")
    a = p.parse_args()
    if not (1 <= a.cycles <= 200 and 1 <= a.idle <= 120 and
            320 <= a.width <= 5000 and 240 <= a.height <= 3000 and 1 <= a.dpr <= 3):
        p.error("Invalid cycles, idle duration, viewport size or DPR")
    if a.channel and a.executable:
        p.error("Choose either --channel or --executable")
    return a


def browser_processes(browser_cdp):
    """CPU times are cumulative CPU seconds. RSS may count shared pages twice."""
    result = {}
    for proc in browser_cdp.send("SystemInfo.getProcessInfo")["processInfo"]:
        pid = int(proc["id"])
        info = {"type": proc["type"], "cpu_seconds": proc["cpuTime"]}
        if psutil:
            try:
                mi = psutil.Process(pid).memory_info()
                info["rss_bytes"] = mi.rss
                if hasattr(mi, "private"):
                    info["private_bytes"] = mi.private
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        result[pid] = info
    return result


def mark(cdp, browser_cdp):
    perf = {m["name"]: m["value"] for m in cdp.send("Performance.getMetrics")["metrics"]}
    dom = cdp.send("Memory.getDOMCounters")
    proc = browser_processes(browser_cdp)
    return {"time": time.perf_counter(), "perf": perf, "dom": dom, "processes": proc}


def summarize(marking):
    p = marking["perf"]
    procs = marking["processes"].values()
    totals = {}
    for key in ("rss_bytes", "private_bytes"):
        known = [x[key] for x in procs if key in x]
        totals[key.replace("_bytes", "_mib")] = round(sum(known) / MIB, 2) if known else None
        totals[key.replace("_bytes", "_processes_sampled")] = len(known)
    procs_by_type = {}
    for proc in procs:
        row = procs_by_type.setdefault(proc["type"], {"count": 0, "rss_mib": None, "private_mib": None})
        row["count"] += 1
        for key in ("rss_bytes", "private_bytes"):
            if key in proc:
                field = key.replace("_bytes", "_mib")
                row[field] = round((row[field] or 0) + proc[key] / MIB, 2)
    return {
        "js_heap_used_mib": round(p["JSHeapUsedSize"] / MIB, 3) if "JSHeapUsedSize" in p else None,
        "js_heap_total_mib": round(p["JSHeapTotalSize"] / MIB, 3) if "JSHeapTotalSize" in p else None,
        "dom": marking["dom"],
        "browser_processes": len(marking["processes"]),
        **totals,
        "by_process_type": procs_by_type,
    }


def interval(before, after):
    seconds = after["time"] - before["time"]
    common = before["processes"].keys() & after["processes"].keys()
    cpu = sum(max(0, after["processes"][pid]["cpu_seconds"] -
                  before["processes"][pid]["cpu_seconds"]) for pid in common)
    metrics = {}
    for key in DURATION_KEYS:
        if key in before["perf"] and key in after["perf"]:
            d = after["perf"][key] - before["perf"][key]
            metrics[key] = round(d, 4) if key.endswith("Duration") else int(d)
    return {
        "wall_seconds": round(seconds, 3),
        "browser_cpu_seconds_common_processes": round(cpu, 4),
        "browser_cpu_percent_one_core_equivalent": round(cpu / seconds * 100, 2),
        "processes_started": len(after["processes"].keys() - before["processes"].keys()),
        "processes_exited": len(before["processes"].keys() - after["processes"].keys()),
        "renderer_metrics_delta_seconds_or_counts": metrics,
        "end": summarize(after),
    }


def click_step(page, selector):
    """Synthetic DOM click timing, with two animation frames as paint proxy.
    Not a timing of physical gaze/dwell or actual compositor presentation.
    """
    return page.evaluate("""selector => new Promise((resolve, reject) => {
        const button=document.querySelector(selector);
        if (!button || button.disabled) { reject(new Error('Unavailable: '+selector)); return; }
        const start=performance.now();
        button.click();
        const handlerMs=performance.now()-start;
        const timeout=setTimeout(()=>resolve({handlerMs,frameMs:null}),500);
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
            clearTimeout(timeout);
            resolve({handlerMs,frameMs:performance.now()-start});
        }));
    })""", selector)


def play_chapters(page, chapters, timings):
    for chapter in chapters:
        timings.append(click_step(page, f".chapter:nth-child({chapter['id']})"))
        for action in chapter["actions"]:
            if isinstance(action, dict):
                for _ in range(action["keys"]):
                    timings.append(click_step(page, ".keyboard-expected"))
                if not action["auto"]:
                    timings.append(click_step(page, ".navigation button:nth-child(2)"))
                continue
            if action == "reveal":
                selector = ".desktop button.reveal"
            elif action in ("dashboard", "pause", "resume", "keyboard", "switcher"):
                selector = ".desktop button.tool-action"
            elif action in ("calibrate", "sleep"):
                selector = ".desktop .dashboard-action"
            elif action == "confirm-sleep":
                selector = ".sleep-dialog-button.action"
            elif action == "wake-device":
                selector = ".wake-button"
            elif action in ("start-calibration", "close-calibration"):
                selector = ".desktop button.calibration-control"
            elif action in ("center-target", "corner-targets"):
                selector = ".desktop .calibration-target:not([hidden])"
                if action == "corner-targets":
                    for _ in range(3):
                        timings.append(click_step(page, selector))
            elif action and action.startswith("switcher-"):
                selector = ".switcher-action"
            elif action is None:
                selector = ".navigation button:nth-child(2)"
            else:
                raise RuntimeError(f"Profiler needs a driver for action {action!r}")
            timings.append(click_step(page, selector))
        if not page.locator("main.menu-view .chapter-grid").count():
            raise RuntimeError("Expected the chapter to finish at the menu")


def percentile(values, level):
    values = sorted(v for v in values if v is not None)
    return round(values[max(0, math.ceil(len(values) * level) - 1)], 3) if values else None


def timing_summary(timings):
    return {k: {
        "p50_ms": percentile([x[k] for x in timings], .5),
        "p95_ms": percentile([x[k] for x in timings], .95),
        "maximum_ms": percentile([x[k] for x in timings], 1),
        "samples": sum(x[k] is not None for x in timings),
    } for k in ("handlerMs", "frameMs")}


def idle_sample(page, seconds, cdp, browser_cdp):
    before = mark(cdp, browser_cdp)
    page.wait_for_timeout(seconds * 1000)
    return interval(before, mark(cdp, browser_cdp))


def post_gc(cdp, browser_cdp):
    # Force GC only outside measured intervals to compare retained heap/DOM.
    cdp.send("HeapProfiler.collectGarbage")
    return summarize(mark(cdp, browser_cdp))


def main():
    args = parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT / "public")))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}"
    report = {}
    try:
        with sync_playwright() as p:
            launch_args = {"headless": not args.headed}
            if args.channel:
                launch_args["channel"] = args.channel
            if args.executable:
                launch_args["executable_path"] = args.executable
            browser = p.chromium.launch(**launch_args)
            try:
                context = browser.new_context(viewport={"width": args.width, "height": args.height},
                                              device_scale_factor=args.dpr)
                page = context.new_page()
                page.bring_to_front()
                cdp = context.new_cdp_session(page)
                browser_cdp = browser.new_browser_cdp_session()
                cdp.send("Performance.enable")
                cdp.send("Network.enable")
                net = {"local_requests": 0, "nonlocal_network_requests": 0,
                       "inline_resource_events": 0, "encoded_bytes": 0}
                def on_request(event):
                    uri = event["request"]["url"]
                    key = ("local_requests" if uri.startswith(url + "/") else
                           "inline_resource_events" if uri.startswith(("data:", "blob:")) else
                           "nonlocal_network_requests")
                    net[key] += 1

                def on_loading_finished(event):
                    net["encoded_bytes"] += int(event.get("encodedDataLength", 0))

                cdp.on("Network.requestWillBeSent", on_request)
                cdp.on("Network.loadingFinished", on_loading_finished)
                before = mark(cdp, browser_cdp)
                page.goto(url, wait_until="load")
                page.locator(".chapter-grid").wait_for()
                after = mark(cdp, browser_cdp)
                nav = page.evaluate("""() => {
                    const n=performance.getEntriesByType('navigation')[0];
                    return {domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,
                            transferBytes:n.transferSize,resources:performance.getEntriesByType('resource').length};
                }""")
                report.update({
                    "browser": browser.version, "viewport": [args.width, args.height],
                    "dpr": args.dpr, "headed": args.headed, "psutil_available": psutil is not None,
                    "cold_start": {"navigation": nav, **interval(before, after), "network": dict(net)},
                    "notes": [
                        "Fresh isolated browser profile and loopback HTTP server; not actual Hostinger network performance.",
                        "Browser-process RSS can double count shared pages; private bytes are available on some systems.",
                        "CPU is one-core equivalent, not whole-system Task Manager percentage; exited processes can undercount.",
                        "CDP heap is JS heap, not total browser RAM. Forced GC samples are not normal peak RAM.",
                        "Synthetic DOM click handler and animation-frame proxy are not gaze dwell time or input-to-display latency.",
                        "Separate browser/OS/TD Control profiling is needed for real eye-gaze workload.",
                    ],
                })
                # The initial setting is On. Turn it off for idle and replay measurements.
                if page.locator("#speech").get_attribute("aria-pressed") == "true":
                    page.locator("#speech").click()
                chapters = page.evaluate("""() => window.TRAINER_CHAPTERS.filter(c=>c.pages).map(c=>({id:c.id,actions:c.pages.map(p=>p.keys?{keys:p.keys.length,auto:!!p.auto}:p.action||null)}))""")
                if [c["id"] for c in chapters] != [1, 2, 3, 4, 5, 6, 7, 8]:
                    raise RuntimeError("Update the profiler chapter driver for the new playable chapters")
                report["idle_menu"] = idle_sample(page, args.idle, cdp, browser_cdp)
                # Warm cache and reach completed menu before comparing post-GC baselines.
                warm = []
                play_chapters(page, chapters, warm)
                report["warmup_timing"] = timing_summary(warm)
                report["warm_menu_after_gc"] = post_gc(cdp, browser_cdp)
                # Sample a stationary review screen with narration disabled.
                click_step(page, ".chapter:nth-child(2)")
                click_step(page, ".desktop button.reveal")
                click_step(page, ".desktop button.tool-action")
                report["idle_dashboard"] = idle_sample(page, args.idle, cdp, browser_cdp)
                click_step(page, ".navigation button:nth-child(4)")
                # Complete/replay the dashboard from its first page; the warmup menu was already Complete.
                report["stress_before_gc"] = post_gc(cdp, browser_cdp)
                before = mark(cdp, browser_cdp)
                timings = []
                for _ in range(args.cycles):
                    play_chapters(page, chapters, timings)
                report["stress"] = {"cycles": args.cycles, "screens": args.cycles * sum(len(c["actions"]) for c in chapters),
                                    "timing": timing_summary(timings), **interval(before, mark(cdp, browser_cdp))}
                report["stress_after_gc"] = post_gc(cdp, browser_cdp)
                if args.speech:
                    available = page.evaluate("() => !!window.speechSynthesis?.getVoices().some(v=>v.localService && /^en/i.test(v.lang))")
                    report["speech"] = {"local_english_voice_available": available}
                    if available:
                        page.locator("#speech").click()
                        before = mark(cdp, browser_cdp)
                        click_step(page, ".chapter:nth-child(1)")
                        page.wait_for_timeout(args.idle * 1000)
                        report["speech"]["sample"] = interval(before, mark(cdp, browser_cdp))
                        page.keyboard.press("Escape")
                        click_step(page, ".navigation button:nth-child(4)")
                report["network_final"] = net
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    rendered = json.dumps(report, indent=2)
    if args.output:
        args.output.write_text(rendered + "\n", encoding="utf-8")
    print(rendered)


if __name__ == "__main__":
    main()
