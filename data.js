export const continents = ["Asia", "Europe", "Africa", "Americas", "Oceania"];
export const names = {
  Asia: "Asia",
  Europe: "Eropa",
  Africa: "Afrika",
  Americas: "Amerika",
  Oceania: "Oseania",
};
export const years = Array.from({ length: 12 }, (_, i) => 1952 + i * 5);

export function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.shift() !== "country,year,pop,continent,lifeExp,gdpPercap")
    throw new Error("Kolom dataset tidak sesuai.");
  const rows = lines.map((line) => {
    const values = [];
    let value = "",
      quoted = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' && quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') quoted = !quoted;
      else if (char === "," && !quoted) {
        values.push(value);
        value = "";
      } else value += char;
    }
    values.push(value);
    if (quoted || values.length !== 6)
      throw new Error("Baris CSV tidak valid.");
    const [country, year, pop, continent, lifeExp, gdpPercap] = values;
    return {
      country,
      year: Number(year),
      pop: Number(pop),
      continent,
      lifeExp: Number(lifeExp),
      gdpPercap: Number(gdpPercap),
    };
  });
  if (
    !rows.length ||
    rows.some(
      (r) =>
        !r.country ||
        !continents.includes(r.continent) ||
        !years.includes(r.year) ||
        ![r.pop, r.lifeExp, r.gdpPercap].every(
          (v) => Number.isFinite(v) && v > 0,
        ),
    )
  )
    throw new Error("Dataset berisi nilai yang tidak valid.");
  return rows;
}
export const sumPopulation = (rows) =>
  rows.reduce((sum, row) => sum + row.pop, 0);
export const mean = (rows, key = "lifeExp") =>
  rows.length ? rows.reduce((sum, row) => sum + row[key], 0) / rows.length : 0;
export function selectRows(rows, year, continent = "all") {
  return rows.filter(
    (r) =>
      r.year === Number(year) &&
      (continent === "all" || r.continent === continent),
  );
}
export function ranking(rows, key, limit = 10) {
  return [...rows]
    .sort((a, b) => b[key] - a[key] || a.country.localeCompare(b.country))
    .slice(0, limit);
}
export function composition(rows, continent) {
  if (continent === "all")
    return continents.map((c) => ({
      label: names[c],
      value: sumPopulation(rows.filter((r) => r.continent === c)),
      key: c,
    }));
  const top = ranking(rows, "pop", 5);
  const rest = sumPopulation(rows) - sumPopulation(top);
  const slices = top.map((r) => ({
    label: r.country,
    value: r.pop,
    key: r.country,
  }));
  if (rest > 0)
    slices.push({ label: "Negara lainnya", value: rest, key: "other" });
  return slices;
}
export function toCSV(rows) {
  const escape = (value) => '"' + String(value).replaceAll('"', '""') + '"';
  return (
    "\uFEFF" +
    [
      "country,year,pop,continent,lifeExp,gdpPercap",
      ...rows.map((r) =>
        [r.country, r.year, r.pop, r.continent, r.lifeExp, r.gdpPercap]
          .map(escape)
          .join(","),
      ),
    ].join("\r\n")
  );
}
