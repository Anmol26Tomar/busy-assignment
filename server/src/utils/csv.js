function formatCsvValue(value) {
  if (value === null || value === undefined) {
    return "";
  }
  const str = value instanceof Date ? value.toISOString() : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(columns, rows) {
  const headerLine = columns.map((col) => formatCsvValue(col.label)).join(",");
  const dataLines = rows.map((row) =>
    columns.map((col) => formatCsvValue(col.value(row))).join(",")
  );
  return [headerLine, ...dataLines].join("\r\n");
}

module.exports = {
  formatCsvValue,
  toCsv,
};
