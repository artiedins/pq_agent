#!/usr/bin/env python3
import csv
from dataclasses import dataclass
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import socket


@dataclass
class ServerConfig:
    host: str = "0.0.0.0"
    port: int = 8000
    root_dir: Path = Path(__file__).resolve().parent
    web_dir: Path = Path(__file__).resolve().parent / "web"


@dataclass
class ScoreWeights:
    # Composite = weighted mean of the six benchmarks divided by the weight sum (4.0).
    swe_atlas: float = 1.0
    adev: float = 0.77
    birth: float = 0.5
    trivia: float = 0.2
    tbs: float = 0.7
    amaze: float = 0.83

    @property
    def total(self):
        return self.swe_atlas + self.adev + self.birth + self.trivia + self.tbs + self.amaze


WEIGHTS = ScoreWeights()

# Display name, lab, and Honeywell tier per model slug. Any slug missing here still gets
# plotted: the name comes from the slug and the lab from its prefix. The tier marks the
# curated compliance highlights only (AWS GovCloud and non-Chinese open-weight models).
MODEL_META = {
    "openai/gpt-6.2-astra": ("GPT-6.2 Astra", "OpenAI", "openai", "standard"),
    "google/gemini-4-neon": ("Gemini 4 Neon", "Google", "google", "standard"),
    "openai/gpt-6.2-sol": ("GPT-6.2 Sol", "OpenAI", "openai", "standard"),
    "anthropic/claude-opus-5.5": ("Claude Opus 5.5", "Anthropic", "anthropic", "standard"),
    "openai/gpt-6.1-terra": ("GPT-6.1 Terra", "OpenAI", "openai", "standard"),
    "google/gemini-4-hydrogen": ("Gemini 4 Hydrogen", "Google", "google", "standard"),
    "minimax/minimax-m4": ("MiniMax M4", "MiniMax", "other", "standard"),
    "anthropic/claude-sonnet-5.5": ("Claude Sonnet 5.5", "Anthropic", "anthropic", "standard"),
    "amazon/ergo-1.0": ("Amazon Ergo 1.0", "Amazon", "other", "standard"),
    "tencent/hy4": ("Tencent HY4", "Tencent", "other", "standard"),
    "deepseek-v4.1-flash": ("DeepSeek V4.1 Flash", "DeepSeek", "deepseek", "standard"),
    "meta/muse-ember": ("Muse Ember", "Meta", "meta", "standard"),
    "google/gemini-3.8-flash": ("Gemini 3.8 Flash", "Google", "google", "standard"),
    "thinkingmachines/inkling-2-small:free": ("Inkling 2 Small", "Thinking Machines", "other", "onprem_open"),
    "openai/gpt-5.6-terra": ("GPT-5.6 Terra", "OpenAI", "openai", "govcloud"),
    "qwen3.8-flash": ("Qwen3.8 Flash", "Alibaba Qwen", "qwen", "standard"),
    "grok-4.7": ("Grok 4.7", "xAI", "xai", "standard"),
    "openai/gpt-6-luna": ("GPT-6 Luna", "OpenAI", "openai", "standard"),
    "glm-5.3": ("GLM-5.3", "Z.ai", "zai", "standard"),
    "openai/gpt-5.6-luna": ("GPT-5.6 Luna", "OpenAI", "openai", "govcloud"),
    "glm-5.3-flash": ("GLM-5.3 Flash", "Z.ai", "zai", "standard"),
    "stepfun/step-5": ("Step-5", "StepFun", "other", "standard"),
    "qwen/qwen4-35b-a3b": ("Qwen4 35B A3B", "Alibaba Qwen", "qwen", "standard"),
    "claude-haiku-5-5": ("Claude Haiku 5.5", "Anthropic", "anthropic", "standard"),
    "beam-free": ("Beam Free", "OpenCode Go", "other", "standard"),
    "qwen/qwen3.8-27b": ("Qwen3.8 27B", "Alibaba Qwen", "qwen", "standard"),
    "inkling-2-mini": ("Inkling 2 Mini", "Thinking Machines", "other", "standard"),
}


# OpenCode Go plan allowances live in web/opencode_go.json (copied from opencode-go.md) so
# serve.py picks up table edits per request without a restart, and the frontend can also read
# the same file if an older serve.py instance is still running.
def load_opencode_go_data(root_dir):
    path = root_dir / "web" / "opencode_go.json"
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


# Benchmark rows name the same model in different styles from the Go catalog: "openai/gpt-6-luna"
# against "gpt-6-luna", "tencent/hy4" against "hy4", "inkling-2-small:free" against a hypothetical
# "inkling-2-small-free". Comparing normalized names is what lets a row served by Azure, Vertex or
# an OpenRouter route claim the Go allowance of the model it serves. Matching stays exact (no
# prefix rule) so hy4 and hy4-flash or gpt-6-luna and gpt-6-luna-decision never collide.
def normalize_model_name(slug):
    name = slug.rsplit("/", 1)[-1].strip().lower()
    for suffix in (":free", "-free"):
        if name.endswith(suffix):
            name = name[: -len(suffix)]
            break
    return name.replace("_", "-")


def build_go_lookup(go_data):
    calls = go_data["calls"]
    slug_map = go_data.get("slugMap", {})
    # The alias map carries the documented renames ("beam-free" is now "beam-contributor" after
    # the md's withdrawal note); the name rule covers everything else, whatever endpoint served it.
    by_name = {normalize_model_name(name): name for name in calls}
    unlimited_plot_value = go_data.get("unlimitedPlotValue", 75000)

    def lookup(slug):
        go_slug = slug_map.get(slug) or by_name.get(normalize_model_name(slug))
        if go_slug is None or go_slug not in calls:
            return None
        published = calls[go_slug]
        # opencode-go.md publishes "Unlimited" for three plans. They have no numeric figure, so
        # the chart plots them at a fixed value above every metered row: visible on the axis
        # without pretending the plan carries a published count.
        unlimited = published is None
        return {
            "slug": go_slug,
            "calls": unlimited_plot_value if unlimited else published,
            "unlimited": unlimited,
        }

    return lookup


LAB_BY_PREFIX = {
    "openai": ("OpenAI", "openai"),
    "anthropic": ("Anthropic", "anthropic"),
    "google": ("Google", "google"),
    "meta": ("Meta", "meta"),
    "x-ai": ("xAI", "xai"),
    "deepseek": ("DeepSeek", "deepseek"),
    "qwen": ("Alibaba Qwen", "qwen"),
    "moonshotai": ("Moonshot AI", "moonshot"),
    "z-ai": ("Z.ai", "zai"),
}


def load_metric_csv(path):
    records = {}
    with path.open(newline="", encoding="utf-8") as handle:
        for row in csv.reader(handle):
            if len(row) < 4:
                continue
            slug, value = row[1].strip(), row[3].strip()
            if slug in records:
                continue
            records[slug] = {
                "date": row[0].strip().replace("_", "-"),
                "provider": row[2].strip(),
                "value": float(value) if value else None,
            }
    return records


def lookup_meta(slug):
    if slug in MODEL_META:
        return MODEL_META[slug]
    prefix = slug.split("/")[0] if "/" in slug else ""
    lab, lab_key = LAB_BY_PREFIX.get(prefix, ("Other Labs", "other"))
    return (slug.split("/")[-1], lab, lab_key, "standard")


def build_benchmark_payload(root_dir):
    adev = load_metric_csv(root_dir / "adev_bench.csv")
    amaze = load_metric_csv(root_dir / "amaze_bench.csv")
    birth = load_metric_csv(root_dir / "birth_bench.csv")
    tbs = load_metric_csv(root_dir / "tbs01_bench.csv")
    trivia = load_metric_csv(root_dir / "trivia_bench.csv")
    cost = load_metric_csv(root_dir / "cost_data.csv")
    # swe_atlas_bench.csv carries blanks; swe_atlas_bench_est.csv supplies those cells. That file
    # comes from a separate estimation project and is read-only input here: nothing in this
    # directory computes SWE Atlas estimates. Use the measured score whenever the file has one and
    # the supplied value only where it is blank, and do not mark the filled rows in the payload.
    swe_measured = load_metric_csv(root_dir / "swe_atlas_bench.csv")
    swe_filled = load_metric_csv(root_dir / "swe_atlas_bench_est.csv")
    go_data = load_opencode_go_data(root_dir)
    lookup_go = build_go_lookup(go_data)

    models = []
    dates = []
    skipped = []

    for slug, adev_row in adev.items():
        amaze_row = amaze.get(slug)
        birth_row = birth.get(slug)
        tbs_row = tbs.get(slug)
        trivia_row = trivia.get(slug)
        cost_row = cost.get(slug)
        measured = swe_measured.get(slug, {}).get("value")
        swe_value = measured if measured is not None else swe_filled.get(slug, {}).get("value")
        if (
            adev_row["value"] is None
            or amaze_row is None
            or birth_row is None
            or tbs_row is None
            or trivia_row is None
            or cost_row is None
            or swe_value is None
        ):
            skipped.append(slug)
            continue
        if (
            amaze_row["value"] is None
            or birth_row["value"] is None
            or tbs_row["value"] is None
            or trivia_row["value"] is None
            or cost_row["value"] is None
        ):
            skipped.append(slug)
            continue

        name, lab, lab_key, tier = lookup_meta(slug)
        weighted_sum = (
            WEIGHTS.swe_atlas * swe_value
            + WEIGHTS.adev * adev_row["value"]
            + WEIGHTS.birth * birth_row["value"]
            + WEIGHTS.trivia * trivia_row["value"]
            + WEIGHTS.tbs * tbs_row["value"]
            + WEIGHTS.amaze * amaze_row["value"]
        )
        composite = weighted_sum / WEIGHTS.total
        dates.append(adev_row["date"])
        models.append(
            {
                "slug": slug,
                "name": name,
                "lab": lab,
                "labKey": lab_key,
                "tier": tier,
                "provider": adev_row["provider"],
                "date": adev_row["date"],
                "swe": round(swe_value, 4),
                "adev": round(adev_row["value"], 4),
                "birth": round(birth_row["value"], 4),
                "trivia": round(trivia_row["value"], 4),
                "tbs": round(tbs_row["value"], 4),
                "amaze": round(amaze_row["value"], 4),
                "composite": round(composite, 4),
                "cost": round(cost_row["value"], 4),
                "go": lookup_go(slug),
            }
        )

    for slug in skipped:
        print(f"skipped {slug}: missing benchmark or cost row", flush=True)

    models.sort(key=lambda item: (-item["composite"], item["cost"]))
    for index, item in enumerate(models, start=1):
        item["rank"] = index

    # Paid Pareto frontier: non-dominated models with positive reported cost.
    paid = sorted((m for m in models if m["cost"] > 0), key=lambda m: (m["cost"], -m["composite"]))
    frontier_slugs = []
    best_score = -1.0
    for item in paid:
        if item["composite"] > best_score:
            frontier_slugs.append(item["slug"])
            best_score = item["composite"]

    # OpenCode Go frontier: models no other Go model beats on both axes, i.e. the upper-right
    # staircase of score against calls per 5h. Unlimited rows plot at the fixed convention value,
    # so they take part like any other point.
    go_plotted = sorted(
        (m for m in models if m["go"]),
        key=lambda m: (-m["go"]["calls"], -m["composite"]),
    )
    go_frontier = []
    best_go_score = -1.0
    for item in go_plotted:
        if item["composite"] > best_go_score:
            go_frontier.append(item["slug"])
            best_go_score = item["composite"]
    go_frontier.reverse()

    return {
        "meta": {
            "suite": "Composite Intelligence Benchmark",
            "version": "Dec 2026",
            "dateRange": [min(dates), max(dates)] if dates else [],
            "modelCount": len(models),
            "benchmarks": [
                "SWE Atlas",
                "ADEV Bench",
                "Birth Bench",
                "Trivia Bench",
                "TB Science (TBS01)",
                "Amaze Bench",
            ],
            "weights": {
                "swe": WEIGHTS.swe_atlas,
                "adev": WEIGHTS.adev,
                "birth": WEIGHTS.birth,
                "trivia": WEIGHTS.trivia,
                "tbs": WEIGHTS.tbs,
                "amaze": WEIGHTS.amaze,
                "divisor": round(WEIGHTS.total, 6),
            },
            "costUnit": "USD per suite run",
            "go": {
                "modelCount": len(go_plotted),
                "unlimited": [m["name"] for m in models if m["go"] and m["go"]["unlimited"]],
                "unlimitedPlotValue": go_data.get("unlimitedPlotValue", 75000),
                "unit": go_data.get("unit", "calls per 5-hour window"),
                "source": go_data.get("source", "opencode-go.md"),
            },
        },
        "frontier": frontier_slugs,
        "goFrontier": go_frontier,
        "models": models,
    }


def detect_external_ip():
    # A UDP connect discovers the outbound route interface without transmitting packets.
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            ip = sock.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except OSError:
        pass
    try:
        ip = socket.gethostbyname(socket.gethostname())
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass
    return "127.0.0.1"


class BenchmarkHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True


def make_handler(config):
    class BenchmarkHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(config.web_dir), **kwargs)

        def end_headers(self):
            self.send_header("Cache-Control", "no-cache")
            super().end_headers()

        def do_GET(self):
            clean_path = self.path.split("?", 1)[0]
            if clean_path == "/api/benchmarks.json":
                payload = json.dumps(build_benchmark_payload(config.root_dir), indent=2).encode("utf-8")
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
                return
            super().do_GET()

        def log_message(self, format_str, *args):
            print(f"[{self.log_date_time_string()}] {self.address_string()} - {format_str % args}")

    return BenchmarkHandler


def bind_server(config):
    handler = make_handler(config)
    for offset in range(20):
        port = config.port + offset
        try:
            return BenchmarkHTTPServer((config.host, port), handler), port
        except OSError:
            continue
    raise OSError(f"Could not bind to any port in range {config.port}-{config.port + 19}")


def main():
    config = ServerConfig()
    server, port = bind_server(config)
    external_ip = detect_external_ip()
    print(f"Serving benchmark plots from {config.web_dir}", flush=True)
    print(f"External URL: http://{external_ip}:{port}/", flush=True)
    print(f"Bound to:     http://{config.host}:{port}/", flush=True)
    print("Press Ctrl+C to stop.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
