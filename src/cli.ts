import { readFileSync } from "node:fs";

import { computeStats, formatReport, parseCsv } from "./stats.ts";

const USAGE = [
  "usage: csvstats <file.csv>",
  "",
  "Print column count, null counts and min/max values for a CSV file.",
].join("\n");

type Options = {
  file: string;
  help: boolean;
};

export function parseArgs(argv: string[]): Options {
  const files: string[] = [];
  let help = false;
  for (const arg of argv) {
    if (arg === "-h" || arg === "--help") {
      help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      files.push(arg);
    }
  }
  if (files.length > 1) {
    throw new Error("expected exactly one file");
  }
  return { file: files[0] ?? "", help };
}

export function run(argv: string[], write: (text: string) => void): number {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    write(`${(error as Error).message}\n${USAGE}\n`);
    return 2;
  }
  if (options.help) {
    write(`${USAGE}\n`);
    return 0;
  }
  if (options.file === "") {
    write(`${USAGE}\n`);
    return 2;
  }
  let text: string;
  try {
    text = readFileSync(options.file, "utf8");
  } catch {
    write(`cannot read ${options.file}\n`);
    return 1;
  }
  const table = parseCsv(text);
  if (table.header.length === 0) {
    write(`no columns found in ${options.file}\n`);
    return 1;
  }
  write(`${formatReport(computeStats(table))}\n`);
  write(`rows: ${table.rows.length}  columns: ${table.header.length}\n`);
  return 0;
}

if (process.argv[1] && process.argv[1].endsWith("cli.ts")) {
  process.exitCode = run(process.argv.slice(2), (text) => {
    process.stdout.write(text);
  });
}
