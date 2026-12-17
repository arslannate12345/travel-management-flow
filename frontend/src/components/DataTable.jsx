import React, { useMemo, useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';

/**
 * Reusable data table with:
 *  - Search box
 *  - Sortable columns
 *  - Pagination (page size selector)
 *  - Print button (opens a clean print window with the current view)
 *  - Download Excel button (full dataset, all visible columns)
 */
const DataTable = ({
  columns,        // [{ key, label, render?(row), value?(row), sortable?, width?, align? }]
  rows,           // array of objects
  title = 'Table',
  initialPageSize = 10,
  searchable = true,
  emptyText = 'No records found.',
  tableClassName = 'data-table',
  toolbarExtra = null,   // extra buttons/controls on the right of the toolbar
  rowKey = (r) => r.id,
}) => {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: null, dir: 'asc' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const tableRef = useRef(null);

  const cellValue = (row, col) => {
    if (col.value) return col.value(row);
    if (col.render) return undefined;
    const v = row[col.key];
    return v === null || v === undefined ? '' : v;
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((r) =>
      columns.some((c) => {
        let v = c.value ? c.value(r) : r[c.key];
        if (v === null || v === undefined) return false;
        if (React.isValidElement(v)) v = undefined;
        return String(v).toLowerCase().includes(q);
      })
    );
  }, [rows, columns, query]);

  const sorted = useMemo(() => {
    if (!sort.key) return filtered;
    const col = columns.find((c) => c.key === sort.key);
    const getVal = (r) => {
      let v = col?.value ? col.value(r) : r[sort.key];
      if (typeof v === 'string') return v.toLowerCase();
      return v;
    };
    const arr = [...filtered];
    arr.sort((a, b) => {
      const va = getVal(a), vb = getVal(b);
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === 'number' && typeof vb === 'number') return sort.dir === 'asc' ? va - vb : vb - va;
      return sort.dir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
    return arr;
  }, [filtered, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => sorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sorted, safePage, pageSize]
  );

  useEffect(() => { setPage(1); }, [query, pageSize, rows.length]);

  const toggleSort = (key) => {
    setSort((p) => (p.key === key ? { key, dir: p.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  };

  const exportExcel = () => {
    const data = sorted.map((r) => {
      const o = {};
      columns.forEach((c) => {
        let v = c.value ? c.value(r) : r[c.key];
        if (React.isValidElement(v)) v = undefined;
        o[c.label] = v ?? '';
      });
      return o;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = columns.map((c) => ({ wch: Math.max(c.label.length + 4, 14) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `${title.replace(/[^\w]+/g, '_')}.xlsx`);
  };

  const printTable = () => {
    const headers = columns.map((c) => `<th>${c.label}</th>`).join('');
    const body = paged.map((r) => (
      '<tr>' + columns.map((c) => {
        let v = c.value ? c.value(r) : r[c.key];
        if (React.isValidElement(v)) v = undefined;
        return `<td>${(v ?? '') === '' ? '-' : String(v)}</td>`;
      }).join('') + '</tr>'
    )).join('');
    const win = window.open('', '_blank', 'width=1000,height=700');
    if (!win) return;
    win.document.write(`
      <html><head><title>${title}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 24px; color: #14213d; }
        h1 { font-size: 18px; margin-bottom: 4px; }
        .meta { color: #64748b; font-size: 12px; margin-bottom: 16px; }
        table { border-collapse: collapse; width: 100%; font-size: 12px; }
        th { background: #80011f; color: #fff; padding: 8px; text-align: left; }
        td { border-bottom: 1px solid #efe6e7; padding: 8px; }
        tr:nth-child(even) td { background: #f8fafc; }
        @media print { body { padding: 0; } }
      </style></head><body>
      <h1>NESPAK — Travel Management System</h1>
      <div class="meta">${title} · Printed ${new Date().toLocaleString()} · ${sorted.length} record(s)</div>
      <table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div>
      <div className="table-toolbar">
        <div className="table-toolbar-left">
          {searchable && (
            <input
              className="table-search"
              placeholder="🔍 Search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          <span className="table-count">{sorted.length} record(s)</span>
        </div>
        <div className="table-toolbar-right">
          {toolbarExtra}
          <button className="btn btn-sm btn-secondary" onClick={printTable} title="Print table">🖨️ Print</button>
          <button className="btn btn-sm btn-success" onClick={exportExcel} title="Download as Excel">📥 Excel</button>
        </div>
      </div>
      <div className="table-wrapper" ref={tableRef}>
        <table className={tableClassName}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  data-sortable={c.sortable !== false ? 'true' : 'false'}
                  style={{ width: c.width, textAlign: c.align, cursor: c.sortable === false ? 'default' : 'pointer' }}
                  onClick={() => c.sortable !== false && toggleSort(c.key)}
                  title={c.sortable !== false ? 'Click to sort' : undefined}
                >
                  {c.label}
                  {sort.key === c.key && <span className="sort-arrow">{sort.dir === 'asc' ? '▲' : '▼'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.map((r, i) => (
              <tr key={rowKey(r, i)}>
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' || c.align === 'center' ? 'num' : ''} style={{ textAlign: c.align }}>{c.render ? c.render(r, i) : cellValue(r, c)}</td>
                ))}
              </tr>
            ))}
            {paged.length === 0 && (
              <tr><td colSpan={columns.length} style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>{emptyText}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="table-pagination">
        <div className="pagination-info">
          Showing {sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sorted.length)} of {sorted.length}
        </div>
        <div className="pagination-controls">
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} title="Rows per page">
            {[5, 10, 25, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
          </select>
          <button className="btn btn-sm btn-secondary" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>‹ Prev</button>
          <span className="pagination-page">Page {safePage} / {totalPages}</span>
          <button className="btn btn-sm btn-secondary" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>Next ›</button>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
