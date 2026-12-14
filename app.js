import {
  continents,
  names,
  years,
  parseCSV,
  sumPopulation,
  mean,
  selectRows,
  ranking,
  composition,
  toCSV,
} from "./data.js";

const $ = (id) => document.getElementById(id);
const fmt = (value, digits = 0) =>
  new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
const compact = (value) =>
  value >= 1e9
    ? `${fmt(value / 1e9, 2)} miliar`
    : `${fmt(value / 1e6, 2)} juta`;
const style = getComputedStyle(document.documentElement);
const colors = Object.fromEntries(
  continents.map((c) => [
    c,
    style.getPropertyValue("--" + c.toLowerCase()).trim(),
  ]),
);
const gray = style.getPropertyValue("--other").trim();
const muted = style.getPropertyValue("--muted").trim();
const grid = style.getPropertyValue("--line").trim();
const animation = matchMedia("(prefers-reduced-motion: reduce)").matches
  ? false
  : { duration: 300 };
const params = new URLSearchParams(location.search);
let selectedYear = years.includes(Number(params.get("year")))
  ? Number(params.get("year"))
  : 2007;
let selectedContinent = continents.includes(params.get("continent"))
  ? params.get("continent")
  : "all";
let rows = [],
  scoped = [],
  charts = [],
  page = 1,
  sortKey = "country",
  ascending = true;
const pageSize = 8;

function cell(text, tag = "td") {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
function swatch(color) {
  const dot = document.createElement("span");
  dot.className = "swatch";
  dot.style.backgroundColor = color;
  dot.setAttribute("aria-hidden", "true");
  return dot;
}
function baseOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "oklch(.265 .015 77)",
        padding: 12,
        cornerRadius: 6,
        titleFont: { size: 11 },
        bodyFont: { size: 11 },
        displayColors: true,
      },
    },
  };
}
const axis = (title, extra = {}) => ({
  title: { display: true, text: title, color: muted, font: { size: 9 } },
  border: { display: false },
  ticks: { color: muted, font: { size: 9 }, padding: 8 },
  grid: { color: grid, drawTicks: false },
  ...extra,
});

function renderCharts() {
  charts.forEach((chart) => chart.destroy());
  charts = [];
  const visibleContinents =
    selectedContinent === "all" ? continents : [selectedContinent];
  const trend = visibleContinents.map((c) => ({
    label: names[c],
    data: years.map((y) => mean(selectRows(rows, y, c))),
    borderColor: colors[c],
    backgroundColor: colors[c],
    pointBackgroundColor: colors[c],
    pointBorderColor: colors[c],
    pointRadius: (context) =>
      years[context.dataIndex] === selectedYear ? 4 : 0,
    pointHoverRadius: 5,
    borderWidth: 2.2,
    tension: 0.2,
  }));
  const lineOptions = baseOptions();
  lineOptions.scales = {
    x: axis("Tahun", {
      grid: { display: false },
      ticks: {
        color: muted,
        font: { size: 9 },
        maxTicksLimit: 6,
        maxRotation: 0,
      },
    }),
    y: axis("Harapan hidup (tahun)", {
      min: 20,
      max: 90,
      ticks: { color: muted, font: { size: 9 }, stepSize: 20 },
    }),
  };
  lineOptions.interaction = { intersect: false, mode: "index" };
  lineOptions.plugins.tooltip.callbacks = {
    label: (context) =>
      `${context.dataset.label}: ${fmt(context.parsed.y, 2)} tahun`,
  };
  const marker = {
    id: "selectedYear",
    beforeDatasetsDraw(chart) {
      const x = chart.scales.x.getPixelForValue(years.indexOf(selectedYear));
      const { ctx, chartArea } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = gray;
      ctx.lineWidth = 1;
      ctx.moveTo(x, chartArea.top);
      ctx.lineTo(x, chartArea.bottom);
      ctx.stroke();
      ctx.restore();
    },
  };
  charts.push(
    new Chart($("line-chart"), {
      type: "line",
      data: { labels: years, datasets: trend },
      options: lineOptions,
      plugins: [marker],
    }),
  );
  $("line-legend").replaceChildren(
    ...visibleContinents.map((c) => {
      const el = document.createElement("span");
      el.className = "legend-item";
      el.append(swatch(colors[c]), names[c]);
      return el;
    }),
  );
  const header = document.createElement("tr");
  header.append(
    cell("Tahun", "th"),
    ...visibleContinents.map((c) => cell(`${names[c]} (tahun)`, "th")),
  );
  [...header.children].forEach((th) => (th.scope = "col"));
  $("trend-head").replaceChildren(header);
  $("trend-body").replaceChildren(
    ...years.map((y) => {
      const tr = document.createElement("tr");
      tr.append(
        cell(y),
        ...visibleContinents.map((c) =>
          cell(fmt(mean(selectRows(rows, y, c)), 2)),
        ),
      );
      return tr;
    }),
  );

  const metric = $("bar-metric").value;
  const isLife = metric === "lifeExp";
  const unit = isLife ? "tahun" : "$ internasional (PPP)";
  let bars =
    selectedContinent === "all"
      ? continents
          .map((c) => ({
            label: names[c],
            value: mean(
              scoped.filter((r) => r.continent === c),
              metric,
            ),
            color: colors[c],
          }))
          .sort((a, b) => b.value - a.value)
      : ranking(scoped, metric, 10).map((r) => ({
          label: r.country,
          value: r[metric],
          color: colors[selectedContinent],
        }));
  const barOptions = baseOptions();
  barOptions.indexAxis = "y";
  barOptions.scales = {
    x: axis(
      isLife
        ? "Harapan hidup (tahun)"
        : "PDB per kapita ($ internasional, PPP)",
      {
        beginAtZero: true,
        ...(isLife ? { max: 90 } : {}),
        ticks: {
          color: muted,
          font: { size: 9 },
          maxTicksLimit: 5,
          callback: (v) =>
            isLife ? fmt(v) : v >= 1000 ? `${fmt(v / 1000)} rb` : fmt(v),
        },
      },
    ),
    y: axis("", {
      title: { display: false },
      grid: { display: false },
      ticks: { color: muted, font: { size: 10 }, autoSkip: false },
    }),
  };
  barOptions.plugins.tooltip.callbacks = {
    label: (context) => `${fmt(context.parsed.x, 2)} ${unit}`,
  };
  charts.push(
    new Chart($("bar-chart"), {
      type: "bar",
      data: {
        labels: bars.map((b) => b.label),
        datasets: [
          {
            label: isLife ? "Harapan hidup" : "PDB per kapita",
            data: bars.map((b) => b.value),
            backgroundColor: bars.map((b) => b.color),
            hoverBackgroundColor: bars.map((b) => b.color),
            borderRadius: 4,
            maxBarThickness: 23,
          },
        ],
      },
      options: barOptions,
    }),
  );
  $("bar-title").textContent =
    selectedContinent === "all"
      ? `${isLife ? "Harapan hidup" : "PDB per kapita"} antar benua`
      : `${Math.min(10, scoped.length)} negara: ${isLife ? "harapan hidup" : "PDB per kapita"} tertinggi`;
  $("bar-subtitle").textContent =
    `${selectedContinent === "all" ? "Rata-rata sederhana antarnegara" : names[selectedContinent]} · ${selectedYear} · ${unit}`;
  $("bar-unit").textContent =
    `${isLife ? "Harapan hidup" : "PDB per kapita"} (${unit})`;
  $("bar-chart").setAttribute(
    "aria-label",
    `Grafik batang ${$("bar-title").textContent}, ${selectedYear}. Nilai tersedia pada tabel perbandingan.`,
  );
  $("bar-body").replaceChildren(
    ...bars.map((b) => {
      const tr = document.createElement("tr");
      tr.append(cell(b.label), cell(fmt(b.value, 2)));
      return tr;
    }),
  );

  const slices = composition(scoped, selectedContinent);
  const palette =
    selectedContinent === "all"
      ? slices.map((s) => colors[s.key])
      : [...Object.values(colors), gray];
  const total = sumPopulation(scoped);
  const pieOptions = baseOptions();
  pieOptions.plugins.tooltip.callbacks = {
    label: (context) =>
      `${fmt(context.parsed)} jiwa (${fmt((context.parsed / total) * 100, 2)}%)`,
  };
  charts.push(
    new Chart($("pie-chart"), {
      type: "pie",
      data: {
        labels: slices.map((s) => s.label),
        datasets: [
          {
            data: slices.map((s) => s.value),
            backgroundColor: palette,
            hoverBackgroundColor: palette,
            borderColor: "oklch(1 0 0)",
            borderWidth: 3,
            hoverOffset: 5,
          },
        ],
      },
      options: pieOptions,
    }),
  );
  $("pie-legend").replaceChildren(
    ...slices.map((s, i) => {
      const li = document.createElement("li");
      const line = document.createElement("div");
      line.className = "legend-row";
      const percent = document.createElement("strong");
      percent.textContent = `${fmt((s.value / total) * 100, 1)}%`;
      line.append(swatch(palette[i]), s.label, percent);
      const population = document.createElement("div");
      population.className = "legend-pop";
      population.textContent = `${fmt(s.value)} jiwa`;
      li.append(line, population);
      return li;
    }),
  );
  $("pie-subtitle").textContent =
    selectedContinent === "all"
      ? `Proporsi populasi menurut benua · ${selectedYear}`
      : `Proporsi populasi negara di ${names[selectedContinent]} · ${selectedYear}`;
  $("pie-note").textContent =
    selectedContinent === "all"
      ? "Cakupan: 142 negara dalam dataset, bukan seluruh populasi dunia."
      : "Lima negara berpopulasi terbesar; sisanya digabung sebagai “Negara lainnya”, jika ada.";
}

function renderTable() {
  const term = $("search").value.trim().toLocaleLowerCase("id-ID");
  const filtered = scoped.filter((r) =>
    r.country.toLocaleLowerCase("id-ID").includes(term),
  );
  filtered.sort((a, b) => {
    const aValue = sortKey === "continent" ? names[a.continent] : a[sortKey];
    const bValue = sortKey === "continent" ? names[b.continent] : b[sortKey];
    const order =
      typeof aValue === "string"
        ? aValue.localeCompare(bValue, "id")
        : aValue - bValue;
    return ascending ? order : -order;
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.min(page, pages);
  const start = (page - 1) * pageSize;
  $("country-body").replaceChildren(
    ...filtered.slice(start, start + pageSize).map((r) => {
      const tr = document.createElement("tr");
      const continent = cell("");
      const badge = document.createElement("span");
      badge.className = "continent-cell";
      badge.append(swatch(colors[r.continent]), names[r.continent]);
      continent.append(badge);
      tr.append(
        cell(r.country),
        continent,
        cell(fmt(r.pop)),
        cell(`${fmt(r.lifeExp, 2)} tahun`),
        cell(`$ ${fmt(r.gdpPercap, 2)}`),
      );
      return tr;
    }),
  );
  $("empty").hidden = filtered.length > 0;
  $("table-count").textContent = filtered.length
    ? `${start + 1}–${Math.min(start + pageSize, filtered.length)} dari ${filtered.length} negara · ${selectedYear}`
    : "0 negara ditemukan";
  $("page-label").textContent = `${page} / ${pages}`;
  $("previous").disabled = page === 1;
  $("next").disabled = page === pages;
  document.querySelectorAll("[data-sort]").forEach((button) => {
    const selected = button.dataset.sort === sortKey;
    button
      .closest("th")
      .setAttribute(
        "aria-sort",
        selected ? (ascending ? "ascending" : "descending") : "none",
      );
    button.querySelector("span").textContent = selected
      ? ascending
        ? "↑"
        : "↓"
      : "↕";
  });
}

function render() {
  scoped = selectRows(rows, selectedYear, selectedContinent);
  const baseline = selectRows(rows, 1952, selectedContinent);
  const life = mean(scoped);
  const delta = life - mean(baseline);
  $("country-count").textContent = fmt(scoped.length);
  $("country-note").textContent =
    selectedContinent === "all"
      ? "5 benua dalam dataset"
      : `Negara di ${names[selectedContinent]}`;
  $("population").textContent = compact(sumPopulation(scoped));
  $("population").title = `${fmt(sumPopulation(scoped))} jiwa`;
  $("life-expectancy").textContent = fmt(life, 1);
  $("life-change").textContent =
    `${delta > 0 ? "+" : ""}${fmt(delta, 1)} tahun`;
  $("life-change").className = delta >= 0 ? "positive" : "negative";
  $("scope-label").textContent =
    `${selectedContinent === "all" ? "Semua benua" : names[selectedContinent]} · ${selectedYear}`;
  $("status").textContent =
    `Menampilkan ${scoped.length} negara · ${selectedYear} · Data historis, interval 5 tahun`;
  if (selectedYear === 1952) {
    $("insight-title").textContent = "Awal sebuah perjalanan.";
    $("insight-copy").textContent =
      `Pada 1952, rata-rata harapan hidup dalam cakupan adalah ${fmt(life, 1)} tahun. Pilih tahun berikutnya untuk menelusuri perubahannya.`;
  } else {
    $("insight-title").textContent =
      `${fmt(Math.abs(delta), 1)} tahun ${delta >= 0 ? "lebih panjang." : "lebih pendek."}`;
    $("insight-copy").textContent =
      `Rata-rata harapan hidup ${selectedContinent === "all" ? "di 142 negara" : `di ${names[selectedContinent]}`} ${delta >= 0 ? "meningkat" : "menurun"} dari ${fmt(mean(baseline), 1)} tahun pada 1952 menjadi ${fmt(life, 1)} tahun pada ${selectedYear}.`;
  }
  const url = new URL(location.href);
  url.searchParams.set("year", selectedYear);
  url.searchParams.set("continent", selectedContinent);
  history.replaceState(null, "", url);
  renderCharts();
  renderTable();
}

async function load() {
  $("error").hidden = true;
  $("dashboard").hidden = false;
  $("dashboard").setAttribute("aria-busy", "true");
  $("status").textContent = "Memuat dataset Gapminder…";
  for (const id of ["download", "year", "continent", "reset"])
    $(id).disabled = true;
  try {
    if (typeof Chart === "undefined")
      throw new Error("Library Chart.js tidak tersedia. Muat ulang halaman.");
    const response = await fetch("data/gapminder.csv");
    if (!response.ok)
      throw new Error(`Dataset tidak tersedia (HTTP ${response.status}).`);
    rows = parseCSV(await response.text());
    Chart.defaults.font.family = "Inter, Segoe UI, Arial, sans-serif";
    Chart.defaults.color = muted;
    $("year").replaceChildren(
      ...years.map((y) => {
        const option = new Option(y, y);
        option.selected = y === selectedYear;
        return option;
      }),
    );
    $("continent").replaceChildren(
      new Option("Semua benua", "all"),
      ...continents.map((c) => new Option(names[c], c)),
    );
    $("continent").value = selectedContinent;
    render();
    for (const id of ["download", "year", "continent", "reset"])
      $(id).disabled = false;
  } catch (error) {
    charts.forEach((chart) => chart.destroy());
    charts = [];
    $("dashboard").hidden = true;
    $("error").hidden = false;
    $("error-detail").textContent =
      `${error.message} Pastikan aplikasi dibuka melalui server web, kemudian coba lagi.`;
    $("status").textContent = "Gagal memuat dashboard.";
  } finally {
    $("dashboard").setAttribute("aria-busy", "false");
  }
}

$("year").addEventListener("change", () => {
  selectedYear = Number($("year").value);
  page = 1;
  render();
});
$("continent").addEventListener("change", () => {
  selectedContinent = $("continent").value;
  page = 1;
  render();
});
$("bar-metric").addEventListener("change", renderCharts);
$("search").addEventListener("input", () => {
  page = 1;
  renderTable();
});
$("previous").addEventListener("click", () => {
  page--;
  renderTable();
});
$("next").addEventListener("click", () => {
  page++;
  renderTable();
});
document.querySelectorAll("[data-sort]").forEach((button) =>
  button.addEventListener("click", () => {
    const key = button.dataset.sort;
    ascending =
      key === sortKey ? !ascending : key === "country" || key === "continent";
    sortKey = key;
    page = 1;
    renderTable();
  }),
);
$("reset").addEventListener("click", () => {
  selectedYear = 2007;
  selectedContinent = "all";
  page = 1;
  sortKey = "country";
  ascending = true;
  $("year").value = "2007";
  $("continent").value = "all";
  $("bar-metric").value = "lifeExp";
  $("search").value = "";
  render();
});
$("download").addEventListener("click", () => {
  const url = URL.createObjectURL(
    new Blob([toCSV(scoped)], { type: "text/csv;charset=utf-8;" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `atlas-kehidupan-${selectedYear}-${selectedContinent}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("retry").addEventListener("click", load);
const navLinks = [...document.querySelectorAll(".nav-link")];
const observer = new IntersectionObserver(
  (entries) => {
    const visible = entries.find((entry) => entry.isIntersecting);
    if (visible)
      navLinks.forEach((link) =>
        link.classList.toggle("active", link.hash === "#" + visible.target.id),
      );
  },
  { rootMargin: "-5% 0px -65% 0px" },
);
["ringkasan", "visualisasi", "data-negara", "tentang"].forEach((id) =>
  observer.observe($(id)),
);
load();
