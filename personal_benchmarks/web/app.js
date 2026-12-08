const SVG_NS = "http://www.w3.org/2000/svg";

const LAB_META = [
  { key: "openai", label: "OpenAI", cssVar: "--lab-openai" },
  { key: "anthropic", label: "Anthropic", cssVar: "--lab-anthropic" },
  { key: "google", label: "Google", cssVar: "--lab-google" },
  { key: "meta", label: "Meta", cssVar: "--lab-meta" },
  { key: "xai", label: "xAI", cssVar: "--lab-xai" },
  { key: "deepseek", label: "DeepSeek", cssVar: "--lab-deepseek" },
  { key: "qwen", label: "Qwen", cssVar: "--lab-qwen" },
  { key: "moonshot", label: "Moonshot AI", cssVar: "--lab-moonshot" },
  { key: "zai", label: "Z.ai", cssVar: "--lab-zai" },
  { key: "other", label: "Other Labs", cssVar: "--lab-other" },
];

const TIER_INFO = {
  govcloud: {
    short: "AWS GovCloud",
    badge: "AWS GovCloud · Export Control",
    scatterTag: "GovCloud",
    tableText: "AWS GovCloud (Export-Controlled)",
    tooltipText: "Honeywell Aerospace Approved · AWS GovCloud (Export Control)",
  },
  onprem_open: {
    short: "On-Prem Open",
    badge: "On-Prem Open-Weight · Non-Chinese",
    scatterTag: "On-Prem Open",
    tableText: "On-Prem Open-Weight (Non-Chinese)",
    tooltipText: "Honeywell Eligible · On-Prem Open-Weight (Non-Chinese)",
  },
  standard: {
    short: "Commercial / Other",
    badge: "",
    scatterTag: "",
    tableText: "Standard (Not GovCloud / On-Prem)",
    tooltipText: "",
  },
};

const state = {
  data: null,
  tierFilter: "all",
  labFilter: null,
  scale: "log",
  showFrontier: true,
  scaleGo: "log",
  showGoFrontier: true,
  hoveredSlug: null,
};

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) {
      el.setAttribute(k, String(v));
    }
  }
  if (text !== null) {
    el.textContent = text;
  }
  return el;
}

function labColor(labKey) {
  return `var(--lab-${labKey})`;
}

function formatCost(cost) {
  if (cost === 0) return "$0.00";
  if (cost < 1) return `$${cost.toFixed(2)}`;
  if (cost < 10) return `$${cost.toFixed(2)}`;
  return `$${cost.toFixed(2)}`;
}

function isModelHighlighted(model) {
  if (state.labFilter && model.labKey !== state.labFilter) {
    return false;
  }
  if (state.tierFilter === "eligible") {
    return model.tier === "govcloud" || model.tier === "onprem_open";
  }
  if (state.tierFilter === "govcloud") {
    return model.tier === "govcloud";
  }
  if (state.tierFilter === "onprem_open") {
    return model.tier === "onprem_open";
  }
  return true;
}

function createLabMark(labKey, x, y, size = 14) {
  const g = svgEl("g", {
    transform: `translate(${x}, ${y})`,
    "aria-hidden": "true",
  });
  const s = size;
  const c = labColor(labKey);

  if (labKey === "openai") {
    g.appendChild(svgEl("circle", { cx: s / 2, cy: s / 2, r: s * 0.44, fill: "none", stroke: c, "stroke-width": 1.7 }));
    g.appendChild(svgEl("path", {
      d: `M ${s * 0.5} ${s * 0.14} L ${s * 0.78} ${s * 0.68} L ${s * 0.22} ${s * 0.68} Z`,
      fill: "none",
      stroke: c,
      "stroke-width": 1.35,
      "stroke-linejoin": "round",
    }));
  } else if (labKey === "anthropic") {
    g.appendChild(svgEl("path", {
      d: `M ${s * 0.2} ${s * 0.85} L ${s * 0.48} ${s * 0.15} L ${s * 0.64} ${s * 0.15} L ${s * 0.88} ${s * 0.85}`,
      fill: "none",
      stroke: c,
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }));
    g.appendChild(svgEl("line", {
      x1: s * 0.33, y1: s * 0.62, x2: s * 0.74, y2: s * 0.62,
      stroke: c, "stroke-width": 1.7, "stroke-linecap": "round",
    }));
  } else if (labKey === "google") {
    g.appendChild(svgEl("path", {
      d: `M ${s * 0.5} ${s * 0.06} Q ${s * 0.5} ${s * 0.5} ${s * 0.94} ${s * 0.5} Q ${s * 0.5} ${s * 0.5} ${s * 0.5} ${s * 0.94} Q ${s * 0.5} ${s * 0.5} ${s * 0.06} ${s * 0.5} Q ${s * 0.5} ${s * 0.5} ${s * 0.5} ${s * 0.06} Z`,
      fill: c,
    }));
  } else if (labKey === "meta") {
    g.appendChild(svgEl("path", {
      d: `M ${s * 0.14} ${s * 0.56} C ${s * 0.14} ${s * 0.26}, ${s * 0.36} ${s * 0.26}, ${s * 0.5} ${s * 0.5} C ${s * 0.64} ${s * 0.74}, ${s * 0.86} ${s * 0.74}, ${s * 0.86} ${s * 0.44} C ${s * 0.86} ${s * 0.24}, ${s * 0.64} ${s * 0.24}, ${s * 0.5} ${s * 0.5} C ${s * 0.36} ${s * 0.76}, ${s * 0.14} ${s * 0.76}, ${s * 0.14} ${s * 0.56} Z`,
      fill: "none",
      stroke: c,
      "stroke-width": 1.8,
      "stroke-linecap": "round",
    }));
  } else if (labKey === "xai") {
    g.appendChild(svgEl("path", {
      d: `M ${s * 0.2} ${s * 0.2} L ${s * 0.8} ${s * 0.8} M ${s * 0.8} ${s * 0.2} L ${s * 0.2} ${s * 0.8}`,
      stroke: c,
      "stroke-width": 2.1,
      "stroke-linecap": "round",
    }));
  } else if (labKey === "deepseek") {
    g.appendChild(svgEl("path", {
      d: `M ${s * 0.14} ${s * 0.58} Q ${s * 0.35} ${s * 0.16} ${s * 0.72} ${s * 0.42} Q ${s * 0.88} ${s * 0.54} ${s * 0.7} ${s * 0.74} Q ${s * 0.36} ${s * 0.9} ${s * 0.14} ${s * 0.58} Z`,
      fill: c,
    }));
  } else if (labKey === "qwen") {
    g.appendChild(svgEl("polygon", {
      points: `${s * 0.5},${s * 0.1} ${s * 0.88},${s * 0.32} ${s * 0.88},${s * 0.68} ${s * 0.5},${s * 0.9} ${s * 0.12},${s * 0.68} ${s * 0.12},${s * 0.32}`,
      fill: "none",
      stroke: c,
      "stroke-width": 1.8,
      "stroke-linejoin": "round",
    }));
    g.appendChild(svgEl("circle", { cx: s * 0.5, cy: s * 0.5, r: s * 0.16, fill: c }));
  } else {
    g.appendChild(svgEl("rect", {
      x: s * 0.18, y: s * 0.18, width: s * 0.64, height: s * 0.64, rx: 3,
      fill: "none", stroke: c, "stroke-width": 1.7,
    }));
    g.appendChild(svgEl("circle", { cx: s * 0.5, cy: s * 0.5, r: s * 0.14, fill: c }));
  }
  return g;
}

function createShieldIcon(x, y, color) {
  return svgEl("path", {
    d: "M6 1 10.6 2.9v3.2c0 2.7-1.9 4.6-4.6 5.5C3.3 10.7 1.4 8.8 1.4 6.1V2.9L6 1Z",
    transform: `translate(${x}, ${y})`,
    fill: "none",
    stroke: color,
    "stroke-width": 1.45,
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  });
}

function createCubeIcon(x, y, color) {
  const g = svgEl("g", { transform: `translate(${x}, ${y})`, "aria-hidden": "true" });
  g.appendChild(svgEl("path", {
    d: "M6 1.2 10.6 3.7v4.8L6 11 1.4 8.5V3.7L6 1.2Z",
    fill: "none",
    stroke: color,
    "stroke-width": 1.35,
    "stroke-linejoin": "round",
  }));
  g.appendChild(svgEl("path", {
    d: "M1.4 3.7 6 6.1l4.6-2.4M6 6.1V11",
    fill: "none",
    stroke: color,
    "stroke-width": 1.2,
  }));
  return g;
}

function renderBarChart() {
  const container = document.getElementById("bar-chart-stage");
  const models = state.data.models;

  const width = 1040;
  const topPad = 42;
  const bottomPad = 46;
  const rowH = 32;
  const barH = 19;
  const chartLeft = 248;
  const chartRight = 986;
  const chartW = chartRight - chartLeft;
  const height = topPad + models.length * rowH + bottomPad;

  const svg = svgEl("svg", {
    class: "chart-svg",
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-labelledby": "bar-svg-title bar-svg-desc",
  });

  const govCount = models.filter((m) => m.tier === "govcloud").length;
  const openCount = models.filter((m) => m.tier === "onprem_open").length;
  svg.appendChild(svgEl("title", { id: "bar-svg-title" }, "Composite Benchmark Score Horizontal Bar Chart"));
  svg.appendChild(svgEl("desc", { id: "bar-svg-desc" },
    `Horizontal bar chart ranking ${models.length} AI models from highest to lowest weighted mean of SWE Atlas (1.0), Amaze (0.83), ADEV (0.77), TB Science (0.7), Birth (0.5), and Trivia (0.2) divided by 4 on a 0 to 100 zero-baseline scale, highlighting ${govCount} AWS GovCloud and ${openCount} on-prem open-weight non-Chinese models.`
  ));

  const defs = svgEl("defs");
  const hatch = svgEl("pattern", {
    id: "open-weight-hatch",
    width: 7,
    height: 7,
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)",
  });
  hatch.appendChild(svgEl("line", {
    x1: 0, y1: 0, x2: 0, y2: 7,
    stroke: "#ffffff",
    "stroke-opacity": 0.42,
    "stroke-width": 2.4,
  }));
  defs.appendChild(hatch);
  svg.appendChild(defs);

  const ticks = [0, 20, 40, 60, 80, 100];
  const gridGroup = svgEl("g", { "aria-hidden": "true" });

  for (const t of ticks) {
    const x = chartLeft + (t / 100) * chartW;
    gridGroup.appendChild(svgEl("line", {
      x1: x, y1: topPad - 6, x2: x, y2: height - bottomPad + 6,
      stroke: t === 0 ? "var(--axis)" : "var(--grid)",
      "stroke-width": t === 0 ? 1.5 : 1,
      "stroke-dasharray": t === 0 ? null : "3 3",
    }));

    gridGroup.appendChild(svgEl("text", {
      x, y: topPad - 15,
      "text-anchor": "middle",
      fill: "var(--axis)",
      "font-size": 12,
      "font-weight": 550,
    }, String(t)));

    gridGroup.appendChild(svgEl("text", {
      x, y: height - bottomPad + 22,
      "text-anchor": "middle",
      fill: "var(--axis)",
      "font-size": 12,
      "font-weight": 550,
    }, String(t)));
  }

  gridGroup.appendChild(svgEl("text", {
    x: chartLeft + chartW / 2,
    y: height - 6,
    "text-anchor": "middle",
    fill: "var(--text-muted)",
    "font-size": 12,
    "font-weight": 600,
  }, "Composite Benchmark Score (Weighted Mean, 0–100)"));

  svg.appendChild(gridGroup);

  const rowsGroup = svgEl("g");

  models.forEach((m, idx) => {
    const y = topPad + idx * rowH;
    const barY = y + (rowH - barH) / 2;
    const barW = Math.max(2, (m.composite / 100) * chartW);
    const isGov = m.tier === "govcloud";
    const isOpen = m.tier === "onprem_open";
    const highlighted = isModelHighlighted(m);

    const rowG = svgEl("g", {
      class: `bar-row${highlighted ? "" : " is-dimmed"}${state.hoveredSlug === m.slug ? " is-hovered" : ""}`,
      "data-slug": m.slug,
      tabindex: "0",
      role: "button",
      "aria-label": `Rank ${m.rank}, ${m.name} by ${m.lab}, composite score ${m.composite.toFixed(1)}, task cost ${formatCost(m.cost)}${m.tier !== "standard" ? ", " + TIER_INFO[m.tier].tableText : ""}`,
    });

    if (isGov || isOpen) {
      const bandFill = isGov ? "var(--tier-govcloud-bg)" : "var(--tier-onprem-bg)";
      const accent = isGov ? "var(--tier-govcloud)" : "var(--tier-onprem)";
      rowG.appendChild(svgEl("rect", {
        x: 0, y: y + 1, width: width, height: rowH - 2, rx: 6,
        fill: bandFill,
      }));
      rowG.appendChild(svgEl("rect", {
        x: 0, y: y + 2, width: 4, height: rowH - 4, rx: 2,
        fill: accent,
      }));
    }

    rowG.appendChild(svgEl("rect", {
      class: "row-hover-bg",
      x: 0, y: y + 1, width: width, height: rowH - 2, rx: 6,
      fill: "var(--surface-subtle)",
      "fill-opacity": 0,
    }));

    rowG.appendChild(svgEl("rect", {
      class: "row-focus-box",
      x: 1, y: y + 1, width: width - 2, height: rowH - 2, rx: 6,
      fill: "none",
      stroke: "var(--focus-ring)",
      "stroke-opacity": 0,
      "stroke-width": 2,
    }));

    rowG.appendChild(svgEl("text", {
      x: 32,
      y: y + rowH / 2 + 4.5,
      "text-anchor": "end",
      fill: isGov ? "var(--tier-govcloud)" : isOpen ? "var(--tier-onprem)" : "var(--text-muted)",
      "font-size": 12,
      "font-weight": isGov || isOpen ? 700 : 500,
    }, String(m.rank)));

    rowG.appendChild(createLabMark(m.labKey, 42, y + (rowH - 14) / 2, 14));

    rowG.appendChild(svgEl("text", {
      x: 64,
      y: y + rowH / 2 + 4.5,
      fill: "var(--text)",
      "font-size": 12.8,
      "font-weight": isGov || isOpen || m.rank <= 3 ? 650 : 500,
    }, m.name));

    rowG.appendChild(svgEl("rect", {
      x: chartLeft,
      y: barY,
      width: barW,
      height: barH,
      rx: 4,
      fill: labColor(m.labKey),
      stroke: isGov ? "var(--tier-govcloud)" : isOpen ? "var(--tier-onprem)" : "none",
      "stroke-width": isGov || isOpen ? 1.5 : 0,
    }));

    if (isOpen) {
      rowG.appendChild(svgEl("rect", {
        x: chartLeft,
        y: barY,
        width: barW,
        height: barH,
        rx: 4,
        fill: "url(#open-weight-hatch)",
        "pointer-events": "none",
      }));
    }

    const scoreX = chartLeft + barW + 9;
    rowG.appendChild(svgEl("text", {
      x: scoreX,
      y: y + rowH / 2 + 4.5,
      fill: "var(--text)",
      "font-size": 13,
      "font-weight": isGov || isOpen || m.rank <= 3 ? 700 : 600,
    }, m.composite.toFixed(1)));

    if (isGov || isOpen) {
      const badgeX = scoreX + 42;
      const badgeLabel = TIER_INFO[m.tier].badge;
      const badgeW = isGov ? 208 : 244;
      const accent = isGov ? "var(--tier-govcloud)" : "var(--tier-onprem)";

      rowG.appendChild(svgEl("rect", {
        x: badgeX,
        y: y + 6,
        width: badgeW,
        height: 22,
        rx: 11,
        fill: "var(--surface)",
        stroke: accent,
        "stroke-width": 1.25,
      }));

      if (isGov) {
        rowG.appendChild(createShieldIcon(badgeX + 8, y + 10.5, accent));
      } else {
        rowG.appendChild(createCubeIcon(badgeX + 8, y + 10.5, accent));
      }

      rowG.appendChild(svgEl("text", {
        x: badgeX + 24,
        y: y + 21,
        fill: accent,
        "font-size": 11.2,
        "font-weight": 680,
      }, badgeLabel));
    }

    bindInteractiveEvents(rowG, m);
    rowsGroup.appendChild(rowG);
  });

  svg.appendChild(rowsGroup);
  container.replaceChildren(svg);
}

function estimateLabelWidth(text, isPill) {
  return text.length * (isPill ? 6.6 : 6.1) + (isPill ? 18 : 6);
}

function rectsOverlap(a, b, pad = 3) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  );
}

function formatUsd(value) {
  return value < 1 ? `$${value.toFixed(2)}` : `$${value}`;
}

function formatCalls(value) {
  if (value >= 1000) {
    const thousands = value / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`;
  }
  return String(value);
}

// opencode-go.md publishes three plans as Unlimited, so their rows carry no calls figure. The
// chart plots those at a fixed value above every metered row; labels and tables still say
// Unlimited so no published count is invented.
function formatGoCalls(go) {
  if (!go) return "n/a";
  return go.unlimited ? "Unlimited" : go.calls.toLocaleString("en-US");
}

function describeGoCalls(go) {
  if (!go) return "no OpenCode Go allowance";
  if (go.unlimited) {
    return `an Unlimited OpenCode Go allowance, plotted at ${go.calls.toLocaleString("en-US")} calls per 5-hour window`;
  }
  return `${go.calls.toLocaleString("en-US")} OpenCode Go calls per 5-hour window`;
}

function logTicks(candidates, min, max, formatter) {
  return candidates
    .filter((value) => value >= min && value <= max * 1.05)
    .map((value) => ({ val: value, label: formatter(value) }));
}

function linearTicks(max, steps, formatter) {
  const step = steps.find((candidate) => max / candidate <= 7) || steps[steps.length - 1];
  const ticks = [];
  for (let value = 0; value <= max; value += step) {
    ticks.push({ val: value, label: formatter(value) });
  }
  return ticks;
}

// Charts 2 and 3 share this renderer. Chart 2 puts task cost on the x axis, chart 3 puts the
// opencode-go calls per 5-hour window there instead; geometry, markers, tier rings, label
// placement and hover linking are otherwise identical.
const SCATTER_CHARTS = {
  cost: {
    stageId: "scatter-chart-stage",
    svgTitle: "Composite Benchmark Score vs Task Cost Scatter Plot",
    desc: (count) => `Scatter plot of composite 6-benchmark weighted score versus evaluation suite cost in USD across ${count} models, highlighting AWS GovCloud models with crimson-ringed squares, on-prem open-weight non-Chinese models with emerald-ringed diamonds, and the paid Pareto frontier.`,
    labelName: (m) => m.name,
    pointAria: (m) => `composite score ${m.composite.toFixed(1)}, task cost ${formatCost(m.cost)}`,
    xValue: (m) => m.cost,
    xFormatter: formatUsd,
    logTickCandidates: [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30],
    linearMax: (max) => Math.ceil(max),
    linearSteps: [1, 2, 5, 10],
    axisTitle: (isLog) => (isLog ? "Task Cost (USD, Logarithmic Scale)" : "Task Cost (USD, Linear Scale)"),
    models: () => state.data.models,
    frontierSlugs: () => state.data.frontier,
    frontierLabel: "Paid Pareto frontier",
    isLog: () => state.scale === "log",
    showFrontier: () => state.showFrontier,
    labelEveryPoint: false,
  },
  goCalls: {
    stageId: "go-chart-stage",
    svgTitle: "Composite Benchmark Score vs OpenCode Go Calls per 5-Hour Window Scatter Plot",
    desc: (count) => `Scatter plot of composite 6-benchmark weighted score versus the published OpenCode Go calls per 5-hour window across ${count} models that OpenCode Go serves, highlighting the AWS GovCloud model with a crimson-ringed square and the Go allowance frontier. Plans published as Unlimited plot at 75,000 calls.`,
    labelName: (m) => m.name.replace(" (OpenCode)", ""),
    pointAria: (m) => `composite score ${m.composite.toFixed(1)}, ${describeGoCalls(m.go)}`,
    xValue: (m) => m.go.calls,
    xFormatter: formatCalls,
    logTickCandidates: [100, 500, 1000, 5000, 10000, 50000, 75000, 100000],
    linearMax: (max) => Math.ceil(max / 1000) * 1000,
    linearSteps: [1000, 2000, 5000, 10000, 20000],
    axisTitle: (isLog) => (isLog
      ? "OpenCode Go Calls per 5-Hour Window (Logarithmic Scale)"
      : "OpenCode Go Calls per 5-Hour Window (Linear Scale)"),
    models: () => state.data.models.filter((m) => m.go && typeof m.go.calls === "number"),
    frontierSlugs: () => state.data.goFrontier,
    frontierLabel: "Go allowance frontier",
    isLog: () => state.scaleGo === "log",
    showFrontier: () => state.showGoFrontier,
    labelEveryPoint: true,
  },
};

function renderScatter(chartKey) {
  const cfg = SCATTER_CHARTS[chartKey];
  const container = document.getElementById(cfg.stageId);
  const models = cfg.models();
  const frontierSlugs = cfg.frontierSlugs() || [];
  const frontierSet = new Set(frontierSlugs);
  const isLog = cfg.isLog();

  if (!models.length) {
    const empty = document.createElement("p");
    empty.className = "chart-caption";
    empty.textContent = "No models available for this plot.";
    container.replaceChildren(empty);
    return;
  }

  const width = 1040;
  const height = 560;
  const margin = { top: 30, right: 34, bottom: 64, left: 74 };
  const plotTop = margin.top;
  const plotBottom = height - margin.bottom;
  const plotLeft = margin.left;
  const plotRight = width - margin.right;
  const plotH = plotBottom - plotTop;

  // Domains come from the data, so a fresh benchmark drop cannot fall outside the frame.
  const scores = models.map((m) => m.composite);
  const yMin = Math.max(0, Math.floor(Math.min(...scores) / 10) * 10);
  const yMax = Math.ceil(Math.max(...scores) / 10) * 10;
  const yScale = (score) => plotBottom - ((score - yMin) / (yMax - yMin)) * plotH;

  // Every plotted model reports a positive value on x, so the log axis runs the full plot
  // width with a small inset on each side instead of reserving a zero break band.
  const xValues = models.map(cfg.xValue).filter((value) => value > 0);
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const logStart = plotLeft + 16;
  const logEnd = plotRight - 6;
  const logMin = Math.log10(minX / 1.35);
  const logMax = Math.log10(maxX * 1.3);
  const linMax = cfg.linearMax(maxX);

  const xScale = (value) => {
    if (isLog) {
      if (value <= 0) return logStart;
      const ratio = (Math.log10(value) - logMin) / (logMax - logMin);
      return logStart + ratio * (logEnd - logStart);
    }
    return plotLeft + (value / linMax) * (plotRight - plotLeft);
  };

  const svg = svgEl("svg", {
    class: "chart-svg",
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-labelledby": `${cfg.stageId}-svg-title ${cfg.stageId}-svg-desc`,
  });

  svg.appendChild(svgEl("title", { id: `${cfg.stageId}-svg-title` }, cfg.svgTitle));
  svg.appendChild(svgEl("desc", { id: `${cfg.stageId}-svg-desc` }, cfg.desc(models.length)));

  const gridG = svgEl("g", { "aria-hidden": "true" });

  const yTicks = [];
  for (let tick = yMin; tick <= yMax; tick += 10) {
    yTicks.push(tick);
  }
  for (const yt of yTicks) {
    const py = yScale(yt);
    gridG.appendChild(svgEl("line", {
      x1: plotLeft, y1: py, x2: plotRight, y2: py,
      stroke: "var(--grid)", "stroke-width": 1, "stroke-dasharray": "3 3",
    }));
    gridG.appendChild(svgEl("text", {
      x: plotLeft - 12, y: py + 4,
      "text-anchor": "end",
      fill: "var(--axis)",
      "font-size": 12,
      "font-weight": 550,
    }, String(yt)));
  }

  const xTicks = isLog
    ? logTicks(cfg.logTickCandidates, minX, maxX, cfg.xFormatter)
    : linearTicks(linMax, cfg.linearSteps, cfg.xFormatter);

  for (const xt of xTicks) {
    const px = xScale(xt.val);
    gridG.appendChild(svgEl("line", {
      x1: px, y1: plotTop, x2: px, y2: plotBottom,
      stroke: "var(--grid)", "stroke-width": 1, "stroke-dasharray": "3 3",
    }));
    gridG.appendChild(svgEl("text", {
      x: px, y: plotBottom + 22,
      "text-anchor": "middle",
      fill: "var(--axis)",
      "font-size": 12,
      "font-weight": 550,
    }, xt.label));
  }

  gridG.appendChild(svgEl("line", {
    x1: plotLeft, y1: plotTop, x2: plotLeft, y2: plotBottom,
    stroke: "var(--axis)", "stroke-width": 1.35,
  }));

  gridG.appendChild(svgEl("line", {
    x1: plotLeft, y1: plotBottom, x2: plotRight, y2: plotBottom,
    stroke: "var(--axis)", "stroke-width": 1.35,
  }));

  gridG.appendChild(svgEl("text", {
    x: plotLeft + (plotRight - plotLeft) / 2,
    y: height - 10,
    "text-anchor": "middle",
    fill: "var(--text-muted)",
    "font-size": 12.5,
    "font-weight": 600,
  }, cfg.axisTitle(isLog)));

  gridG.appendChild(svgEl("text", {
    x: 20,
    y: plotTop + plotH / 2,
    transform: `rotate(-90 20 ${plotTop + plotH / 2})`,
    "text-anchor": "middle",
    fill: "var(--text-muted)",
    "font-size": 12.5,
    "font-weight": 600,
  }, "Composite Benchmark Score (Weighted 6-Bench Mean)"));

  const bestGov = models.filter((m) => m.tier === "govcloud").sort((a, b) => b.composite - a.composite)[0];
  const bestOpen = models.filter((m) => m.tier === "onprem_open").sort((a, b) => b.composite - a.composite)[0];

  // Right-edge callouts for the Honeywell tiers. Two tiers can land within a point of each
  // other (GovCloud 49.1 against on-prem 49.6 in this drop), which stacks their labels, so a
  // label is pushed down whenever it would sit on the one above it.
  const thresholds = [
    bestGov && {
      value: bestGov.composite,
      text: `Best AWS GovCloud: ${bestGov.composite.toFixed(1)}`,
      color: "var(--tier-govcloud)",
      opacity: 0.34,
    },
    bestOpen && {
      value: bestOpen.composite,
      text: `Best On-Prem Open: ${bestOpen.composite.toFixed(1)}`,
      color: "var(--tier-onprem)",
      opacity: 0.38,
    },
  ].filter(Boolean).sort((a, b) => b.value - a.value);

  const thresholdBoxes = [];
  let lastLabelY = -Infinity;

  for (const item of thresholds) {
    const lineY = yScale(item.value);
    const labelY = Math.max(lineY - 6, lastLabelY + 15);
    const labelW = estimateLabelWidth(item.text, false);
    lastLabelY = labelY;

    gridG.appendChild(svgEl("line", {
      x1: plotLeft, y1: lineY, x2: plotRight, y2: lineY,
      stroke: item.color,
      "stroke-opacity": item.opacity,
      "stroke-width": 1.2,
      "stroke-dasharray": "5 5",
    }));
    gridG.appendChild(svgEl("text", {
      x: plotRight - 4,
      y: labelY,
      "text-anchor": "end",
      fill: item.color,
      "font-size": 10.8,
      "font-weight": 650,
    }, item.text));

    thresholdBoxes.push({ x: plotRight - 4 - labelW, y: labelY - 11, w: labelW, h: 14 });
  }

  svg.appendChild(gridG);

  const coords = models.map((m) => ({
    model: m,
    x: xScale(cfg.xValue(m)),
    y: yScale(m.composite),
    r: m.tier === "standard" ? 7.5 : 14.5,
  }));

  // Reserve marker discs and the threshold callouts before placing any text.
  const occupied = coords.map((c) => ({
    x: c.x - c.r,
    y: c.y - c.r,
    w: c.r * 2,
    h: c.r * 2,
  }));
  occupied.push(...thresholdBoxes);

  if (cfg.showFrontier()) {
    const frontierModels = frontierSlugs
      .map((slug) => models.find((m) => m.slug === slug))
      .filter(Boolean);

    if (frontierModels.length > 1) {
      const pts = frontierModels
        .map((m) => `${xScale(cfg.xValue(m)).toFixed(1)},${yScale(m.composite).toFixed(1)}`)
        .join(" ");
      const fg = svgEl("g", { "aria-hidden": "true" });
      fg.appendChild(svgEl("polyline", {
        points: pts,
        fill: "none",
        stroke: "var(--frontier)",
        "stroke-opacity": 0.52,
        "stroke-width": 1.8,
        "stroke-dasharray": "6 4",
        "stroke-linejoin": "round",
      }));

      // The caption sits beside the last frontier segment unless something already owns that
      // spot, in which case it steps down or across before falling back to the default.
      const last = frontierModels[frontierModels.length - 1];
      const prev = frontierModels[frontierModels.length - 2];
      const midX = (xScale(cfg.xValue(prev)) + xScale(cfg.xValue(last))) / 2;
      const midY = (yScale(prev.composite) + yScale(last.composite)) / 2;
      const labelW = estimateLabelWidth(cfg.frontierLabel, false);
      const spots = [
        { dx: -8, dy: -12, anchor: "end" },
        { dx: -8, dy: 22, anchor: "end" },
        { dx: -8, dy: -36, anchor: "end" },
        { dx: 10, dy: 22, anchor: "start" },
        { dx: 10, dy: -34, anchor: "start" },
      ];

      let spot = null;
      for (const candidate of spots) {
        const tx = midX + candidate.dx;
        const ty = midY + candidate.dy;
        const box = { x: candidate.anchor === "end" ? tx - labelW : tx, y: ty - 11, w: labelW, h: 14 };
        if (box.x < plotLeft + 2 || box.x + box.w > plotRight - 2 || box.y < plotTop + 2 || box.y + box.h > plotBottom - 2) {
          continue;
        }
        if (occupied.some((occ) => rectsOverlap(box, occ, 3))) {
          continue;
        }
        spot = { tx, ty, anchor: candidate.anchor, box };
        break;
      }

      if (!spot) {
        spot = {
          tx: midX - 8,
          ty: midY - 12,
          anchor: "end",
          box: { x: midX - 8 - labelW, y: midY - 23, w: labelW, h: 14 },
        };
      }
      occupied.push(spot.box);

      fg.appendChild(svgEl("text", {
        x: spot.tx,
        y: spot.ty,
        "text-anchor": spot.anchor,
        fill: "var(--text-muted)",
        "font-size": 11,
        "font-weight": 600,
        "font-style": "italic",
      }, cfg.frontierLabel));
      svg.appendChild(fg);
    }
  }

  // 60+ points cannot each carry a label without turning into soup, so chart 2 labels the
  // top of the ranking, the compliance highlights and the frontier. The Go chart holds a
  // dozen points, so every one of them gets a label.
  const LABELED_RANK_LIMIT = 10;
  const labelOrder = coords
    .filter((c) => cfg.labelEveryPoint
      || c.model.rank <= LABELED_RANK_LIMIT
      || c.model.tier !== "standard"
      || frontierSet.has(c.model.slug))
    .sort((a, b) => {
      const prio = (m) => {
        if (m.tier === "govcloud") return 0;
        if (m.tier === "onprem_open") return 1;
        if (frontierSet.has(m.slug)) return 2;
        return 3;
      };
      const pa = prio(a.model);
      const pb = prio(b.model);
      if (pa !== pb) return pa - pb;
      return a.model.rank - b.model.rank;
    });

  const offsets = [
    { dx: 14, dy: -10, anchor: "start" },
    { dx: 14, dy: 14, anchor: "start" },
    { dx: -14, dy: -10, anchor: "end" },
    { dx: -14, dy: 14, anchor: "end" },
    { dx: 0, dy: -18, anchor: "middle" },
    { dx: 0, dy: 22, anchor: "middle" },
    { dx: 20, dy: -22, anchor: "start" },
    { dx: -20, dy: -22, anchor: "end" },
    { dx: 20, dy: 24, anchor: "start" },
    { dx: -20, dy: 24, anchor: "end" },
    { dx: 30, dy: 0, anchor: "start" },
    { dx: -30, dy: 0, anchor: "end" },
    { dx: 0, dy: -32, anchor: "middle" },
    { dx: 0, dy: 34, anchor: "middle" },
    { dx: 36, dy: -26, anchor: "start" },
    { dx: -36, dy: -26, anchor: "end" },
    { dx: 36, dy: 28, anchor: "start" },
    { dx: -36, dy: 28, anchor: "end" },
    { dx: 50, dy: -36, anchor: "start" },
    { dx: -50, dy: 36, anchor: "end" },
    { dx: 64, dy: -16, anchor: "start" },
    { dx: 64, dy: 20, anchor: "start" },
    { dx: 64, dy: 44, anchor: "start" },
    { dx: 82, dy: -42, anchor: "start" },
    { dx: 82, dy: 52, anchor: "start" },
    { dx: -64, dy: -38, anchor: "end" },
    { dx: 110, dy: 12, anchor: "start" },
    { dx: 110, dy: -28, anchor: "start" },
    { dx: 110, dy: 48, anchor: "start" },
    { dx: 0, dy: -46, anchor: "middle" },
    { dx: 0, dy: 48, anchor: "middle" },
    { dx: -46, dy: -32, anchor: "end" },
    { dx: 46, dy: 34, anchor: "start" },
    { dx: 90, dy: -8, anchor: "start" },
    { dx: -90, dy: 10, anchor: "end" },
  ];

  const placedLabels = new Map();

  for (const item of labelOrder) {
    const m = item.model;
    const isSpecial = m.tier !== "standard";
    const text = isSpecial ? `${cfg.labelName(m)} · ${TIER_INFO[m.tier].scatterTag}` : cfg.labelName(m);
    const boxW = estimateLabelWidth(text, isSpecial);
    const boxH = isSpecial ? 21 : 15;
    const extraPad = isSpecial ? 7 : 1;

    let chosen = null;
    for (const off of offsets) {
      const dx = off.dx + (off.dx > 0 ? extraPad : off.dx < 0 ? -extraPad : 0);
      const dy = off.dy + (off.dy > 0 ? extraPad : off.dy < 0 ? -extraPad : 0);
      const tx = item.x + dx;
      const ty = item.y + dy;
      let bx = tx;
      if (off.anchor === "end") bx = tx - boxW;
      if (off.anchor === "middle") bx = tx - boxW / 2;
      const by = ty - boxH * 0.72;

      if (bx < plotLeft + 2 || bx + boxW > plotRight - 2 || by < plotTop + 2 || by + boxH > plotBottom - 2) {
        continue;
      }

      const candidate = { x: bx, y: by, w: boxW, h: boxH };
      const collides = occupied.some((occ) => rectsOverlap(candidate, occ, 3));
      if (!collides) {
        chosen = {
          text,
          tx,
          ty,
          anchor: off.anchor,
          box: candidate,
          dist: Math.hypot(dx, dy),
          isSpecial,
        };
        break;
      }
    }

    if (!chosen && (isSpecial || cfg.labelEveryPoint)) {
      // Last resort with a leader line: walk further right and vertically. Honeywell callouts
      // need this, and so does a crowded Go cluster where every point wants its name.
      for (const shiftX of [130, 175, 220, 265, 310]) {
        for (const shiftY of [0, -24, 24, -48, 48, -72, 72, -96]) {
          const tx = Math.min(plotRight - boxW - 4, Math.max(plotLeft + 4, item.x + shiftX));
          const ty = Math.min(plotBottom - 8, Math.max(plotTop + 18, item.y + shiftY));
          const candidate = { x: tx, y: ty - boxH * 0.72, w: boxW, h: boxH };
          if (!occupied.some((occ) => rectsOverlap(candidate, occ, 3))) {
            chosen = { text, tx, ty, anchor: "start", box: candidate, dist: Math.hypot(shiftX, shiftY), isSpecial };
            break;
          }
        }
        if (chosen) break;
      }
    }

    if (chosen) {
      occupied.push(chosen.box);
      placedLabels.set(m.slug, chosen);
    }
  }

  // Draw standard points first so Honeywell highlighted markers sit cleanly on top.
  const drawOrder = [...coords].sort((a, b) => {
    const rank = (m) => (m.tier === "standard" ? 0 : m.tier === "onprem_open" ? 1 : 2);
    return rank(a.model) - rank(b.model);
  });

  const pointsG = svgEl("g");
  const labelsG = svgEl("g");

  for (const item of drawOrder) {
    const m = item.model;
    const isGov = m.tier === "govcloud";
    const isOpen = m.tier === "onprem_open";
    const highlighted = isModelHighlighted(m);
    const dimClass = highlighted ? "" : " is-dimmed";
    const hoverClass = state.hoveredSlug === m.slug ? " is-hovered" : "";

    const g = svgEl("g", {
      class: `scatter-item${dimClass}${hoverClass}`,
      "data-slug": m.slug,
      tabindex: "0",
      role: "button",
      "aria-label": `${m.name} (${m.lab}), ${cfg.pointAria(m)}${m.tier !== "standard" ? ", " + TIER_INFO[m.tier].tableText : ""}`,
    });

    g.appendChild(svgEl("circle", {
      class: "point-focus-ring",
      cx: item.x,
      cy: item.y,
      r: isGov || isOpen ? 18 : 11,
      fill: "none",
      stroke: "var(--focus-ring)",
      "stroke-width": 2.4,
      "stroke-opacity": 0,
    }));

    if (isGov) {
      g.appendChild(svgEl("circle", {
        cx: item.x,
        cy: item.y,
        r: 13.5,
        fill: "var(--tier-govcloud-bg)",
        stroke: "var(--tier-govcloud)",
        "stroke-width": 2.2,
      }));
      g.appendChild(svgEl("rect", {
        class: "point-main",
        x: item.x - 5.5,
        y: item.y - 5.5,
        width: 11,
        height: 11,
        rx: 2.5,
        fill: labColor(m.labKey),
        stroke: "var(--surface)",
        "stroke-width": 1.6,
      }));
    } else if (isOpen) {
      g.appendChild(svgEl("circle", {
        cx: item.x,
        cy: item.y,
        r: 13.5,
        fill: "var(--tier-onprem-bg)",
        stroke: "var(--tier-onprem)",
        "stroke-width": 2.2,
      }));
      g.appendChild(svgEl("polygon", {
        class: "point-main",
        points: `${item.x},${item.y - 7.5} ${item.x + 7.5},${item.y} ${item.x},${item.y + 7.5} ${item.x - 7.5},${item.y}`,
        fill: labColor(m.labKey),
        stroke: "var(--surface)",
        "stroke-width": 1.6,
      }));
    } else {
      g.appendChild(svgEl("circle", {
        class: "point-main",
        cx: item.x,
        cy: item.y,
        r: 6.5,
        fill: labColor(m.labKey),
        stroke: "var(--surface)",
        "stroke-width": 1.8,
      }));
    }

    bindInteractiveEvents(g, m);
    pointsG.appendChild(g);

    const lbl = placedLabels.get(m.slug);
    if (lbl) {
      const lg = svgEl("g", {
        class: `scatter-item${dimClass}${hoverClass}`,
        "data-slug": m.slug,
        "pointer-events": "none",
      });

      if (lbl.dist > 18 || lbl.isSpecial) {
        const edgeX = lbl.anchor === "start" ? lbl.box.x : lbl.anchor === "end" ? lbl.box.x + lbl.box.w : lbl.box.x + lbl.box.w / 2;
        const edgeY = lbl.box.y + lbl.box.h / 2;
        lg.appendChild(svgEl("line", {
          x1: item.x,
          y1: item.y,
          x2: edgeX,
          y2: edgeY,
          stroke: isGov ? "var(--tier-govcloud)" : isOpen ? "var(--tier-onprem)" : "var(--axis)",
          "stroke-opacity": lbl.isSpecial ? 0.65 : 0.4,
          "stroke-width": lbl.isSpecial ? 1.3 : 1,
        }));
      }

      if (lbl.isSpecial) {
        const accent = isGov ? "var(--tier-govcloud)" : "var(--tier-onprem)";
        const bg = isGov ? "var(--tier-govcloud-bg)" : "var(--tier-onprem-bg)";
        lg.appendChild(svgEl("rect", {
          x: lbl.box.x,
          y: lbl.box.y,
          width: lbl.box.w,
          height: lbl.box.h,
          rx: 10.5,
          fill: bg,
          stroke: accent,
          "stroke-width": 1.3,
        }));
        lg.appendChild(svgEl("text", {
          x: lbl.box.x + lbl.box.w / 2,
          y: lbl.box.y + lbl.box.h * 0.7,
          "text-anchor": "middle",
          fill: accent,
          "font-size": 11.2,
          "font-weight": 700,
        }, lbl.text));
      } else {
        lg.appendChild(svgEl("text", {
          x: lbl.tx,
          y: lbl.ty,
          "text-anchor": lbl.anchor,
          fill: "var(--text)",
          "font-size": 11.2,
          "font-weight": frontierSet.has(m.slug) ? 650 : 500,
        }, lbl.text));
      }

      labelsG.appendChild(lg);
    }
  }

  svg.appendChild(pointsG);
  svg.appendChild(labelsG);
  container.replaceChildren(svg);
}

function renderDataTable() {
  const tbody = document.getElementById("benchmark-table-body");
  const frag = document.createDocumentFragment();

  for (const m of state.data.models) {
    const tr = document.createElement("tr");
    if (m.tier === "govcloud") tr.className = "row-govcloud";
    if (m.tier === "onprem_open") tr.className = "row-onprem";

    const cells = [
      { tag: "td", text: String(m.rank), label: "Rank" },
      { tag: "th", text: m.name, scope: "row", label: "Model" },
      { tag: "td", text: m.lab, label: "Lab" },
      { tag: "td", text: TIER_INFO[m.tier].tableText, label: "Honeywell Status" },
      { tag: "td", text: m.swe.toFixed(1), cls: "num", label: "SWE Atlas" },
      { tag: "td", text: typeof m.amaze === "number" ? m.amaze.toFixed(1) : "n/a", cls: "num", label: "Amaze" },
      { tag: "td", text: m.adev.toFixed(1), cls: "num", label: "ADEV" },
      { tag: "td", text: m.tbs.toFixed(1), cls: "num", label: "TB Science" },
      { tag: "td", text: typeof m.birth === "number" ? m.birth.toFixed(1) : "n/a", cls: "num", label: "Birth" },
      { tag: "td", text: m.trivia.toFixed(1), cls: "num", label: "Trivia" },
      { tag: "td", text: m.composite.toFixed(2), cls: "num", label: "Composite" },
      { tag: "td", text: formatCost(m.cost), cls: "num", label: "Task Cost" },
      { tag: "td", text: m.go ? formatGoCalls(m.go) : "n/a", cls: "num", label: "Go Calls / 5h" },
    ];

    for (const c of cells) {
      const el = document.createElement(c.tag);
      el.textContent = c.text;
      if (c.scope) el.scope = c.scope;
      if (c.cls) el.className = c.cls;
      if (c.tag === "td") el.dataset.label = c.label;
      tr.appendChild(el);
    }
    frag.appendChild(tr);
  }

  tbody.replaceChildren(frag);
}

function renderLabLegend() {
  const host = document.getElementById("lab-filters");
  const counts = new Map();
  for (const m of state.data.models) {
    counts.set(m.labKey, (counts.get(m.labKey) || 0) + 1);
  }

  const frag = document.createDocumentFragment();
  for (const lab of LAB_META) {
    const count = counts.get(lab.key) || 0;
    if (!count) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lab-pill";
    btn.dataset.lab = lab.key;
    btn.setAttribute("aria-pressed", String(state.labFilter === lab.key));

    const swatch = document.createElement("span");
    swatch.className = "lab-swatch";
    swatch.style.background = `var(${lab.cssVar})`;
    swatch.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.textContent = lab.label;

    const num = document.createElement("span");
    num.className = "pill-count";
    num.textContent = String(count);

    btn.append(swatch, label, num);
    btn.addEventListener("click", () => {
      state.labFilter = state.labFilter === lab.key ? null : lab.key;
      updateFilterButtons();
      renderCharts();
    });
    frag.appendChild(btn);
  }
  host.replaceChildren(frag);
}

function updateFilterButtons() {
  document.querySelectorAll("#tier-filters .filter-pill").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.tier === state.tierFilter));
  });
  document.querySelectorAll("#lab-filters .lab-pill").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.lab === state.labFilter));
  });
}

function renderCharts() {
  renderBarChart();
  renderScatter("cost");
  renderScatter("goCalls");
}

const tooltipEl = document.getElementById("chart-tooltip");
const tooltipContent = document.getElementById("tooltip-content");
const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");

function positionTooltip(clientX, clientY) {
  const pad = 14;
  const rect = tooltipEl.getBoundingClientRect();
  let left = clientX + 16;
  let top = clientY - rect.height - 14;

  if (left + rect.width > window.innerWidth - pad) {
    left = clientX - rect.width - 16;
  }
  if (left < pad) {
    left = pad;
  }
  if (top < pad) {
    top = clientY + 18;
  }
  if (top + rect.height > window.innerHeight - pad) {
    top = Math.max(pad, window.innerHeight - rect.height - pad);
  }

  tooltipEl.style.left = `${Math.round(left)}px`;
  tooltipEl.style.top = `${Math.round(top)}px`;
}

function showTooltip(model, anchorEvent) {
  const tierBlock = model.tier !== "standard"
    ? `<div class="tt-tier ${model.tier}">${TIER_INFO[model.tier].tooltipText}</div>`
    : "";
  const goBlock = model.go
    ? `<div class="tt-metric"><span class="tt-metric-label">Go Calls / 5h</span><span class="tt-metric-val">${formatGoCalls(model.go)}${model.go.unlimited ? ` (${model.go.calls.toLocaleString("en-US")} plotted)` : ""}</span></div>`
    : "";

  tooltipContent.innerHTML = `
    <div class="tt-head">
      <span class="tt-title">
        <span class="lab-swatch" style="background: ${labColor(model.labKey)}" aria-hidden="true"></span>
        ${model.name}
      </span>
      <span class="tt-rank">#${model.rank} · ${model.lab}</span>
    </div>
    ${tierBlock}
    <div class="tt-grid">
      <div class="tt-metric"><span class="tt-metric-label">Composite</span><span class="tt-metric-val">${model.composite.toFixed(2)}</span></div>
      <div class="tt-metric"><span class="tt-metric-label">Task Cost</span><span class="tt-metric-val">${formatCost(model.cost)}</span></div>
      ${goBlock}
      <div class="tt-metric"><span class="tt-metric-label">SWE Atlas</span><span class="tt-metric-val">${model.swe.toFixed(1)}</span></div>
      <div class="tt-metric"><span class="tt-metric-label">Amaze Bench</span><span class="tt-metric-val">${typeof model.amaze === "number" ? model.amaze.toFixed(1) : "n/a"}</span></div>
      <div class="tt-metric"><span class="tt-metric-label">ADEV Bench</span><span class="tt-metric-val">${model.adev.toFixed(1)}</span></div>
      <div class="tt-metric"><span class="tt-metric-label">TB Science</span><span class="tt-metric-val">${model.tbs.toFixed(1)}</span></div>
      <div class="tt-metric"><span class="tt-metric-label">Birth Bench</span><span class="tt-metric-val">${typeof model.birth === "number" ? model.birth.toFixed(1) : "n/a"}</span></div>
      <div class="tt-metric"><span class="tt-metric-label">Trivia Bench</span><span class="tt-metric-val">${model.trivia.toFixed(1)}</span></div>
      <div class="tt-metric"><span class="tt-metric-label">Eval Date</span><span class="tt-metric-val">${model.date}</span></div>
    </div>
    <div class="tt-foot">
      <span>${model.provider}</span>
      <span>${model.slug}</span>
    </div>
  `;

  tooltipEl.hidden = false;
  if (supportsPopover) {
    try {
      if (!tooltipEl.matches(":popover-open")) {
        tooltipEl.showPopover();
      }
    } catch {
      // Ignore if popover is already open or transitioning.
    }
  }

  if (anchorEvent && typeof anchorEvent.clientX === "number") {
    positionTooltip(anchorEvent.clientX, anchorEvent.clientY);
  } else if (anchorEvent && anchorEvent.currentTarget) {
    const box = anchorEvent.currentTarget.getBoundingClientRect();
    positionTooltip(box.left + box.width / 2, box.top);
  }
}

function hideTooltip() {
  if (supportsPopover) {
    try {
      if (tooltipEl.matches(":popover-open")) {
        tooltipEl.hidePopover();
      }
    } catch {
      // Ignore.
    }
  }
  tooltipEl.hidden = true;
}

function setHoveredModel(slug) {
  state.hoveredSlug = slug;
  document.querySelectorAll("[data-slug]").forEach((el) => {
    el.classList.toggle("is-hovered", Boolean(slug) && el.dataset.slug === slug);
  });
}

function bindInteractiveEvents(el, model) {
  el.addEventListener("pointerenter", (e) => {
    setHoveredModel(model.slug);
    showTooltip(model, e);
  });
  el.addEventListener("pointermove", (e) => {
    if (state.hoveredSlug === model.slug) {
      positionTooltip(e.clientX, e.clientY);
    }
  });
  el.addEventListener("pointerleave", () => {
    setHoveredModel(null);
    hideTooltip();
  });
  el.addEventListener("focus", (e) => {
    setHoveredModel(model.slug);
    showTooltip(model, e);
  });
  el.addEventListener("blur", () => {
    setHoveredModel(null);
    hideTooltip();
  });
}

function initThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  const meta = document.querySelector('meta[name="color-scheme"]');
  const mq = window.matchMedia("(prefers-color-scheme: dark)");

  function getSystemScheme() {
    return mq.matches ? "dark" : "light";
  }

  function getRenderedScheme() {
    if (meta.content === "dark" || meta.content === "light") {
      return meta.content;
    }
    return getSystemScheme();
  }

  btn.addEventListener("click", () => {
    const target = getRenderedScheme() === "dark" ? "light" : "dark";
    if (target === getSystemScheme()) {
      try {
        localStorage.removeItem("color-scheme");
      } catch {
        // Storage may be blocked; apply in memory only.
      }
      meta.content = "light dark";
    } else {
      try {
        localStorage.setItem("color-scheme", target);
      } catch {
        // Storage may be blocked; apply in memory only.
      }
      meta.content = target;
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === "color-scheme") {
      meta.content = event.newValue === "light" || event.newValue === "dark" ? event.newValue : "light dark";
    }
  });
}

function initControls() {
  document.querySelectorAll("#tier-filters .filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tierFilter = btn.dataset.tier;
      updateFilterButtons();
      renderCharts();
    });
  });

  document.querySelectorAll(".seg-btn[data-scale]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.scale = btn.dataset.scale;
      document.querySelectorAll(".seg-btn[data-scale]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.scale === state.scale));
      });
      renderScatter("cost");
    });
  });

  const frontierBtn = document.getElementById("frontier-toggle");
  frontierBtn.addEventListener("click", () => {
    state.showFrontier = !state.showFrontier;
    frontierBtn.setAttribute("aria-pressed", String(state.showFrontier));
    renderScatter("cost");
  });

  document.querySelectorAll(".seg-btn[data-go-scale]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.scaleGo = btn.dataset.goScale;
      document.querySelectorAll(".seg-btn[data-go-scale]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.goScale === state.scaleGo));
      });
      renderScatter("goCalls");
    });
  });

  const goFrontierBtn = document.getElementById("go-frontier-toggle");
  if (goFrontierBtn) {
    goFrontierBtn.addEventListener("click", () => {
      state.showGoFrontier = !state.showGoFrontier;
      goFrontierBtn.setAttribute("aria-pressed", String(state.showGoFrontier));
      renderScatter("goCalls");
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setHoveredModel(null);
      hideTooltip();
    }
  });
}

function renderMetaText() {
  const models = state.data.models;
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText("model-count", String(models.length));
  setText("all-model-count", String(models.length));
  setText("table-model-count", String(models.length));

  // models arrive sorted by composite, so the first match in a tier is that tier's best.
  const bestGov = models.find((m) => m.tier === "govcloud");
  if (bestGov) setText("best-gov", `${bestGov.name} (${bestGov.composite.toFixed(1)})`);
  const bestOpen = models.find((m) => m.tier === "onprem_open");
  if (bestOpen) setText("best-open", `${bestOpen.name} (${bestOpen.composite.toFixed(1)})`);

  const costs = models.map((m) => m.cost).filter((c) => c > 0);
  if (costs.length) {
    setText("cost-range", `${formatCost(Math.min(...costs))} to ${formatCost(Math.max(...costs))}`);
  }

  const goModels = models.filter((m) => m.go);
  setText("go-model-count", String(goModels.length));
  const unlimited = goModels.filter((m) => m.go.unlimited).map((m) => m.name);
  setText("go-unlimited", unlimited.length ? unlimited.join(" and ") : "none");
}

// Older serve.py instances still running in memory serve the updated web/ files from disk
// while returning the pre-Go /api/benchmarks.json payload. Hydrate Go allowances and the Go
// frontier from /opencode_go.json when those fields are absent.
// Mirrors normalize_model_name in serve.py: a benchmark row names its model differently from the
// Go catalog ("openai/gpt-6-luna" against "gpt-6-luna"), so rows served by Azure, Vertex or an
// OpenRouter route still claim the Go allowance of the model they serve.
function normalizeModelName(slug) {
  let name = slug.split("/").pop().trim().toLowerCase();
  for (const suffix of [":free", "-free"]) {
    if (name.endsWith(suffix)) {
      name = name.slice(0, -suffix.length);
      break;
    }
  }
  return name.replaceAll("_", "-");
}

async function hydrateGoData(data) {
  if (Array.isArray(data.goFrontier) && data.models.some((m) => Object.hasOwn(m, "go"))) {
    return;
  }
  const res = await fetch("/opencode_go.json");
  if (!res.ok) {
    data.goFrontier = [];
    return;
  }
  const goData = await res.json();
  const callsMap = goData.calls || {};
  const slugMap = goData.slugMap || {};
  const unlimitedPlotValue = goData.unlimitedPlotValue ?? 75000;
  const byName = new Map(Object.keys(callsMap).map((name) => [normalizeModelName(name), name]));

  for (const m of data.models) {
    let goSlug = slugMap[m.slug];
    if (!goSlug) goSlug = byName.get(normalizeModelName(m.slug));
    if (!goSlug || !Object.hasOwn(callsMap, goSlug)) {
      m.go = null;
      continue;
    }
    const published = callsMap[goSlug];
    const unlimited = published === null;
    m.go = { slug: goSlug, calls: unlimited ? unlimitedPlotValue : published, unlimited };
  }

  const goModels = data.models
    .filter((m) => m.go)
    .sort((a, b) => (b.go.calls - a.go.calls) || (b.composite - a.composite));

  const goFrontier = [];
  let bestScore = -1;
  for (const m of goModels) {
    if (m.composite > bestScore) {
      goFrontier.push(m.slug);
      bestScore = m.composite;
    }
  }
  goFrontier.reverse();
  data.goFrontier = goFrontier;
  data.meta = data.meta || {};
  data.meta.go = {
    modelCount: goModels.length,
    unlimited: data.models.filter((m) => m.go && m.go.unlimited).map((m) => m.name),
    unlimitedPlotValue,
    unit: goData.unit || "calls per 5-hour window",
    source: goData.source || "opencode-go.md",
  };
}

async function main() {
  initThemeToggle();
  initControls();

  const res = await fetch("/api/benchmarks.json");
  if (!res.ok) {
    throw new Error(`Failed to load benchmark data (${res.status})`);
  }
  state.data = await res.json();
  await hydrateGoData(state.data);

  const [startDate, endDate] = state.data.meta.dateRange || [];
  if (startDate && endDate) {
    document.getElementById("suite-version").textContent = `${state.data.meta.version} · ${startDate} to ${endDate}`;
  }

  renderMetaText();
  renderLabLegend();
  renderCharts();
  renderDataTable();
}

main().catch((err) => {
  const stage = document.getElementById("bar-chart-stage");
  stage.textContent = `Could not load benchmark data: ${err.message}`;
});
