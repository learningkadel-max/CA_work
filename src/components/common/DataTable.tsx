import { useMemo, useState, type ReactNode } from "react"
import {
  flexRender,
  type RowData,
  type SortingState,
} from "@tanstack/react-table"
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy"
import {
  RiArrowDownSLine,
  RiArrowUpDownLine,
  RiArrowUpSLine,
  RiCloseLine,
  RiInboxLine,
  RiSearchLine,
} from "@remixicon/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

interface DataTableProps<TData extends RowData, TValue> {
  columns: LegacyColumnDef<TData, TValue>[]
  data: TData[]
  searchPlaceholder?: string
  searchable?: boolean
  pageSize?: number
  emptyMessage?: string
  toolbarExtra?: ReactNode
  rowClassName?: (row: TData) => string
  onRowClick?: (row: TData) => void
  renderRowContextMenu?: (row: TData) => ReactNode
}

export function DataTable<TData extends RowData, TValue = unknown>({
  columns,
  data,
  searchPlaceholder = "Search…",
  searchable = true,
  pageSize = 10,
  emptyMessage = "No records found.",
  toolbarExtra,
  rowClassName: getRowClassName,
  onRowClick,
  renderRowContextMenu,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState("")

  const table = useLegacyTable({
    data,
    columns: columns as LegacyColumnDef<TData, unknown>[],
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize } },
  })

  const filteredCount = table.getFilteredRowModel().rows.length
  const pageIndex = table.getState().pagination.pageIndex
  const pageCount = table.getPageCount()
  const activePageSize = table.getState().pagination.pageSize
  const startItem = filteredCount === 0 ? 0 : pageIndex * activePageSize + 1
  const endItem = Math.min(filteredCount, (pageIndex + 1) * activePageSize)

  const pageNumbers = useMemo(() => {
    if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i)
    const set = new Set<number>([0, pageCount - 1, pageIndex])
    if (pageIndex - 1 >= 0) set.add(pageIndex - 1)
    if (pageIndex + 1 < pageCount) set.add(pageIndex + 1)
    return Array.from(set).sort((a, b) => a - b)
  }, [pageCount, pageIndex])

  return (
    <div className="space-y-3">
      {(searchable || toolbarExtra) && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {searchable ? (
            <InputGroup className="w-full max-w-sm bg-card">
              <InputGroupAddon>
                <RiSearchLine className="size-4" />
              </InputGroupAddon>
              <InputGroupInput
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder={searchPlaceholder}
              />
              {globalFilter && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Clear search"
                    onClick={() => setGlobalFilter("")}
                  >
                    <RiCloseLine className="size-3.5" />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {toolbarExtra}
            <Badge variant="secondary" className="h-6 px-2 text-xs font-normal tabular-nums">
              {filteredCount} {filteredCount === 1 ? "record" : "records"}
            </Badge>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="hover:bg-transparent">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  return (
                    <TableHead key={header.id} className="whitespace-nowrap">
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === "asc" ? (
                            <RiArrowUpSLine className="size-3.5 text-primary" />
                          ) : sorted === "desc" ? (
                            <RiArrowDownSLine className="size-3.5 text-primary" />
                          ) : (
                            <RiArrowUpDownLine className="size-3 opacity-50" />
                          )}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-muted-foreground">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </span>
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="p-4">
                  <Empty className="border-0 py-8">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <RiInboxLine className="size-5 text-muted-foreground" />
                      </EmptyMedia>
                      <EmptyTitle>No matching records</EmptyTitle>
                      <EmptyDescription>{emptyMessage}</EmptyDescription>
                    </EmptyHeader>
                    {globalFilter && (
                      <EmptyContent>
                        <Button size="sm" variant="outline" onClick={() => setGlobalFilter("")}>
                          Clear search filter
                        </Button>
                      </EmptyContent>
                    )}
                  </Empty>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => {
                const rowCells = row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))

                const rowClassName = cn(
                  "transition-colors",
                  onRowClick && "cursor-pointer hover:bg-muted/45",
                  getRowClassName?.(row.original)
                )

                if (renderRowContextMenu) {
                  return (
                    <ContextMenu key={row.id}>
                      <ContextMenuTrigger
                        render={
                          <TableRow
                            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                            className={rowClassName}
                          />
                        }
                      >
                        {rowCells}
                      </ContextMenuTrigger>
                      {renderRowContextMenu(row.original)}
                    </ContextMenu>
                  )
                }

                return (
                  <TableRow
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={rowClassName}
                  >
                    {rowCells}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {pageCount > 1 && (
        <div className="flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
          <div className="tabular-nums">
            Showing <span className="font-medium text-foreground">{startItem}</span>–
            <span className="font-medium text-foreground">{endItem}</span> of{" "}
            <span className="font-medium text-foreground">{filteredCount}</span> records
          </div>
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault()
                    if (table.getCanPreviousPage()) table.previousPage()
                  }}
                  className={!table.getCanPreviousPage() ? "pointer-events-none opacity-45" : undefined}
                />
              </PaginationItem>

              {pageNumbers.map((idx, pos) => {
                const prev = pageNumbers[pos - 1]
                const showEllipsis = pos > 0 && idx - prev > 1
                return (
                  <PaginationItem key={idx} className="flex items-center">
                    {showEllipsis && <PaginationEllipsis />}
                    <PaginationLink
                      href="#"
                      isActive={idx === pageIndex}
                      onClick={(e) => {
                        e.preventDefault()
                        table.setPageIndex(idx)
                      }}
                    >
                      {idx + 1}
                    </PaginationLink>
                  </PaginationItem>
                )
              })}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault()
                    if (table.getCanNextPage()) table.nextPage()
                  }}
                  className={!table.getCanNextPage() ? "pointer-events-none opacity-45" : undefined}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  )
}
