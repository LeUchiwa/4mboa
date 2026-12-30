function escapeCSV(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[";,\n]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

export function downloadCSV(filename, rows, columns) {
  const headerLine = columns.map(c => escapeCSV(c.label)).join(';');
  const bodyLines = (rows || []).map(row =>
    columns.map(c => {
      const val = typeof c.format === 'function' ? c.format(row) : row[c.key];
      return escapeCSV(val);
    }).join(';')
  );
  const csv = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
