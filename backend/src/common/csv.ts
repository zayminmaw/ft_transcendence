// RFC 4180 CSV. A value starting with =, +, -, @, tab or CR gets a leading single quote so spreadsheet apps show it as
// text instead of running it as a formula (CSV injection).
const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const NEEDS_QUOTING = /[",\r\n]/;

export type CsvCell = string | number | boolean | null | undefined;

function formatCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  const text = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  return NEEDS_QUOTING.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function formatCsvRow(values: readonly CsvCell[]): string {
  return values.map(formatCsvCell).join(',');
}

export function buildCsv(headers: readonly string[], rows: readonly (readonly CsvCell[])[]): string {
  return `${[headers, ...rows].map(formatCsvRow).join('\r\n')}\r\n`;
}

export function serializeCsvTable<T extends object>(columns: readonly (keyof T & string)[], rows: readonly T[]): string {
  return buildCsv(columns, rows.map((row) => columns.map((column) => row[column] as CsvCell)));
}

export interface CsvSectionBlock<T extends object = Record<string, CsvCell>> {
  name: string;
  columns: readonly (keyof T & string)[];
  rows: readonly T[];
}

// Several tables in one file: each starts with a `section,<name>` row and they are separated by a blank line.
export function serializeCsvSections(sections: readonly CsvSectionBlock[]): string {
  const blocks = sections.map(({ name, columns, rows }) =>
    [['section', name], columns, ...rows.map((row) => columns.map((column) => row[column] as CsvCell))]
      .map(formatCsvRow)
      .join('\r\n'),
  );
  return `${blocks.join('\r\n\r\n')}\r\n`;
}
