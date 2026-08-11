export type Table = {
  header: string[];
  rows: string[][];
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
