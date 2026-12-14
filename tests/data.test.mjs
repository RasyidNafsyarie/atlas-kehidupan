import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  parseCSV,
  selectRows,
  sumPopulation,
  mean,
  composition,
  ranking,
  toCSV,
  years,
} from "../data.js";
const rows = parseCSV(
  await readFile(new URL("../data/gapminder.csv", import.meta.url), "utf8"),
);

test("dataset lengkap: 142 negara, 12 tahun, tanpa duplikat atau nilai hilang", () => {
  assert.equal(rows.length, 1704);
  assert.equal(new Set(rows.map((r) => r.country)).size, 142);
  assert.equal(rows.filter((r) => r.country === "Congo, Dem. Rep.").length, 12);
  assert.equal(new Set(rows.map((r) => `${r.country}-${r.year}`)).size, 1704);
  years.forEach((year) => assert.equal(selectRows(rows, year).length, 142));
});
test("agregasi 2007 cocok dengan nilai rujukan dataset", () => {
  const data = selectRows(rows, 2007);
  assert.equal(sumPopulation(data), 6251013179);
  assert.ok(Math.abs(mean(data) - 67.00742253521126) < 1e-10);
  assert.equal(selectRows(rows, 2007, "Asia").length, 33);
  assert.equal(selectRows(rows, 2007, "Oceania").length, 2);
});
test("pie mempertahankan total populasi pada setiap tahun dan filter", () => {
  for (const year of years)
    for (const continent of [
      "all",
      "Asia",
      "Europe",
      "Africa",
      "Americas",
      "Oceania",
    ]) {
      const data = selectRows(rows, year, continent);
      const slices = composition(data, continent);
      assert.equal(
        slices.reduce((n, s) => n + s.value, 0),
        sumPopulation(data),
      );
      assert.ok(slices.every((s) => s.value > 0));
      assert.ok(slices.length <= 6);
    }
});
test("ranking harapan hidup 2007 tertinggi Jepang dan tidak mengubah sumber", () => {
  const data = selectRows(rows, 2007);
  const original = [...data];
  assert.equal(ranking(data, "lifeExp")[0].country, "Japan");
  assert.deepEqual(data, original);
});
test("CSV unduhan berisi hanya cakupan terpilih dengan enam kolom", () => {
  const csv = toCSV(selectRows(rows, 1952, "Oceania"));
  assert.equal(csv.split("\r\n").length, 3);
  assert.match(csv, /Australia/);
  assert.match(csv, /New Zealand/);
  assert.doesNotMatch(csv, /Indonesia/);
});
test("format atau angka dataset rusak ditolak", () => {
  assert.throws(() => parseCSV("wrong,header\nx,y"));
  assert.throws(() =>
    parseCSV(
      "country,year,pop,continent,lifeExp,gdpPercap\nA,2007,NaN,Asia,60,300",
    ),
  );
});
