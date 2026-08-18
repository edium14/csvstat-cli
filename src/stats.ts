export type Table = {
  header: string[];
  rows: string[][];
};

export type ColumnStats = {
  name: string;
  present: number;
  nulls: number;
  min: string | null;
  max: string | null;
  numeric: boolean;
};

const NULL_TOKENS = new Set(["", "null", "NULL", "na", "NA", "n/a", "N/A"]);

function splitLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        current += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      fields.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

export function parseCsv(text: string): Table {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length === 0) {
    return { header: [], rows: [] };
  }
  const header = splitLine(lines[0]).map((name) => name.trim());
  const width = header.length;
  const rows = lines.slice(1).map((line) => {
    const cells = splitLine(line).map((cell) => cell.trim());
    const padded = cells.slice(0, width);
    while (padded.length < width) {
      padded.push("");
    }
    return padded;
  });
  return { header, rows };
}

export function isNull(value: string): boolean {
  return NULL_TOKENS.has(value.trim());
}

function compare(a: string, b: string, numeric: boolean): number {
  if (numeric) {
    return Number(a) - Number(b);
  }
  if (a < b) {
    return -1;
  }
  return a > b ? 1 : 0;
}

export function computeStats(table: Table): ColumnStats[] {
  return table.header.map((name, index) => {
    const values = table.rows.map((row) => (row[index] ?? "").trim());
    const filled = values.filter((value) => !isNull(value));
    const numeric =
      filled.length > 0 && filled.every((value) => Number.isFinite(Number(value)));
    let min: string | null = null;
    let max: string | null = null;
    for (const value of filled) {
      if (min === null || compare(value, min, numeric) < 0) {
        min = value;
      }
      if (max === null || compare(value, max, numeric) > 0) {
        max = value;
      }
    }
    return {
      name,
      present: filled.length,
      nulls: values.length - filled.length,
      min,
      max,
      numeric,
    };
  });
}

export function formatReport(stats: ColumnStats[]): string {
  const header = ["column", "present", "nulls", "min", "max"];
  const body = stats.map((column) => [
    column.name,
    String(column.present),
    String(column.nulls),
    column.min ?? "-",
    column.max ?? "-",
  ]);
  const widths = header.map((label, index) =>
    Math.max(label.length, ...body.map((row) => row[index].length)),
  );
  const render = (cells: string[]) =>
    cells.map((cell, index) => cell.padEnd(widths[index])).join("  ").trimEnd();
  const separator = widths.map((width) => "-".repeat(width));
  return [render(header), render(separator), ...body.map(render)].join("\n");
}
