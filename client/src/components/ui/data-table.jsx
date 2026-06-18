import { useState, useRef, useEffect } from "react";
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, ArrowUp, ArrowDown, ArrowUpDown, Columns3, Download, Rows3, Rows2 } from "lucide-react";
import { useI18n } from "../../i18n.js";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from "@tanstack/react-table";

function toCsvCell(v) {
  if (v == null) return "";
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function exportCsv(table, columns, filename) {
  const visibleCols = table.getVisibleLeafColumns();
  const headerRow = visibleCols.map((c) => toCsvCell(c.columnDef.header)).join(",");
  const rows = table.getRowModel().rows.map((row) =>
    visibleCols
      .map((col) => {
        const cell = row.getVisibleCells().find((c) => c.column.id === col.id);
        if (!cell) return "";
        const val = cell.getValue?.();
        if (val != null) return toCsvCell(val);
        const original = row.original;
        return toCsvCell(original[col.columnDef.accessorKey] ?? "");
      })
      .join(",")
  );
  const csv = "﻿" + [headerRow, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "export.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function useClickOutside(ref, onClickOutside) {
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) onClickOutside();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onClickOutside]);
}

function ColumnVisibilityMenu({ table }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const columns = table.getAllLeafColumns().filter((c) => c.id !== "select");
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-medium hover:bg-accent"
        title={t("columns")}
      >
        <Columns3 className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{t("columns")}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-48 rounded-md border bg-popover p-1 shadow-md">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("toggleColumns")}</div>
          {columns.map((col) => (
            <label
              key={col.id}
              className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-accent"
            >
              <input
                type="checkbox"
                checked={col.getIsVisible()}
                onChange={col.getToggleVisibilityHandler()}
                className="h-3 w-3 accent-[var(--color-primary)]"
              />
              <span className="truncate">{col.columnDef.header}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DataTable({ columns, data, searchPlaceholder, pageSize = 100, exportFilename, initialDensity = "comfortable" }) {
  const { t } = useI18n();
  const [sorting, setSorting] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [density, setDensity] = useState(initialDensity);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, columnVisibility: undefined },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const padY = density === "compact" ? "py-1" : "py-2";
  const headerH = density === "compact" ? "h-8" : "h-9";
  const textSize = density === "compact" ? "text-xs" : "text-sm";

  const pageBtn =
    "inline-flex items-center justify-center rounded-md text-xs font-medium h-8 w-8 border border-input bg-background hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          type="search"
          aria-label={t("search")}
          placeholder={searchPlaceholder || t("search")}
          value={globalFilter ?? ""}
          onChange={(e) => setGlobalFilter(e.target.value)}
          className="h-8 w-48 rounded-md border border-input bg-transparent px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDensity((d) => (d === "comfortable" ? "compact" : "comfortable"))}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-input bg-background px-2 text-xs font-medium hover:bg-accent"
            title={density === "comfortable" ? t("densityCompact") : t("densityComfortable")}
          >
            {density === "comfortable" ? <Rows3 className="h-3.5 w-3.5" /> : <Rows2 className="h-3.5 w-3.5" />}
          </button>
          <ColumnVisibilityMenu table={table} />
          <button
            type="button"
            onClick={() => exportCsv(table, columns, exportFilename || "export.csv")}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-medium hover:bg-accent"
            title={t("exportCsv")}
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <span className="ml-1 text-xs text-muted-foreground">
            {t("totalRows", { count: table.getFilteredRowModel().rows.length })}
          </span>
        </div>
      </div>
      <div className="overflow-auto rounded-lg border" style={{ maxHeight: "calc(100vh - 220px)" }}>
        <table className={"w-full caption-bottom " + textSize}>
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur [&_tr]:border-b">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b transition-colors">
                {headerGroup.headers.map((header) => {
                  const align = header.column.columnDef.meta?.align;
                  return (
                    <th
                      key={header.id}
                      className={headerH + " px-3 align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 " + (align === "right" ? "text-right" : "text-left")}
                      style={{ width: header.column.columnDef.size }}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={
                            header.column.getCanSort()
                              ? "flex items-center gap-1 cursor-pointer select-none hover:text-foreground " + (align === "right" ? "justify-end" : "")
                              : ""
                          }
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() &&
                            ({
                              asc: <ArrowUp className="h-3 w-3" />,
                              desc: <ArrowDown className="h-3 w-3" />,
                            }[header.column.getIsSorted()] ?? <ArrowUpDown className="h-3 w-3 opacity-40" />)}
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={padY + " px-3 align-middle [&:has([role=checkbox])]:pr-0 " + (cell.column.columnDef.meta?.align === "right" ? "text-right tabular-nums" : "")}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  {t("noData")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          {t("pageInfo", { current: table.getState().pagination.pageIndex + 1, total: table.getPageCount() })}
        </div>
        <div className="flex items-center gap-1">
          <button className={pageBtn} onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()} aria-label={t("firstPage")}>
            <ChevronsLeft className="h-3.5 w-3.5" />
          </button>
          <button className={pageBtn} onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label={t("prevPage")}>
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button className={pageBtn} onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label={t("nextPage")}>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button className={pageBtn} onClick={() => table.setPageIndex(table.getPageCount() - 1)} disabled={!table.getCanNextPage()} aria-label={t("lastPage")}>
            <ChevronsRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
