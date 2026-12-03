import { useRef, useState } from "react"
import { RiUploadCloud2Line, RiFileTextLine, RiCloseLine } from "@remixicon/react"
import { Button } from "@/components/ui/button"
import { formatFileSize } from "@/lib/format"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const MAX_BYTES = 25 * 1024 * 1024

interface FileDropzoneProps {
  files: File[]
  onChange: (files: File[]) => void
  multiple?: boolean
  accept?: string
  label?: string
  hint?: string
  disabled?: boolean
}

export function FileDropzone({
  files,
  onChange,
  multiple = false,
  accept,
  label = "Click to browse or drag and drop",
  hint = "PDF, Excel, Word, Images or ZIP up to 25 MB",
  disabled = false,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)

  const handleSelected = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return
    const valid: File[] = []
    for (const f of Array.from(incoming)) {
      if (f.size > MAX_BYTES) {
        toast.error(`"${f.name}" exceeds the 25 MB upload limit.`)
        continue
      }
      valid.push(f)
    }
    if (valid.length === 0) return
    if (multiple) {
      const merged = [...files]
      for (const f of valid) {
        if (!merged.some((m) => m.name === f.name && m.size === f.size)) {
          merged.push(f)
        }
      }
      onChange(merged)
    } else {
      onChange([valid[0]])
    }
  }

  return (
    <div className="space-y-2.5">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (!disabled) handleSelected(e.dataTransfer.files)
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
          dragging
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 bg-muted/20 hover:border-primary/50 hover:bg-muted/40",
          disabled && "pointer-events-none opacity-60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          className="hidden"
          onChange={(e) => {
            handleSelected(e.target.files)
            e.target.value = ""
          }}
        />
        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <RiUploadCloud2Line className="size-5" />
        </div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      </div>

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f, idx) => (
            <li
              key={`${f.name}-${f.size}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <RiFileTextLine className="size-4 shrink-0 text-primary" />
                <span className="truncate font-medium text-foreground">{f.name}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">{formatFileSize(f.size)}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((_, i) => i !== idx))}
              >
                <RiCloseLine className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
