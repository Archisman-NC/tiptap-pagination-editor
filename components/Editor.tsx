'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { calculatePageBreaks, MeasuredBlock, PageBreakData } from '@/lib/pagination'
import { PageGapExtension } from './PageGapExtension'
import { debounce } from '@/lib/utils'
import PageBreak from './PageBreak'

const PAGE_HEIGHT = 1122
const TOP_MARGIN = 96
const BOTTOM_MARGIN = 96
const GAP_HEIGHT = 96 + 96 // Top + Bottom margins
const CONTENT_HEIGHT = PAGE_HEIGHT - TOP_MARGIN - BOTTOM_MARGIN

const Editor = () => {
    const editorRef = useRef<HTMLDivElement>(null)
    const [measurements, setMeasurements] = useState<MeasuredBlock[]>([])
    const [pageBreaks, setPageBreaks] = useState<PageBreakData[]>([])
    // New state for purely visual overlay lines (includes Gaps and In-Block breaks)
    const [visualOverlayBreaks, setVisualOverlayBreaks] = useState<number[]>([])
    const [updateTrigger, setUpdateTrigger] = useState(0)

    // Debounce the update trigger to avoid excessive measurements
    const debouncedUpdate = useCallback(
        debounce(() => {
            setUpdateTrigger(prev => prev + 1)
        }, 200),
        []
    )

    const editor = useEditor({
        extensions: [
            StarterKit,
            Table.configure({
                resizable: true,
            }),
            TableRow,
            TableHeader,
            TableCell,
            PageGapExtension,
        ],
        content: `
      <h1>Welcome to the Editor</h1>
      <p>This is a basic Tiptap editor integration.</p>
      <ul>
        <li>Supports bullet lists</li>
        <li>And ordered lists</li>
      </ul>
      <table>
        <tbody>
          <tr>
            <th>Name</th>
            <th>Description</th>
          </tr>
          <tr>
            <td>Item 1</td>
            <td>Description 1</td>
          </tr>
        </tbody>
      </table>
      <p>Try editing this content!</p>
      ${Array(20).fill('<p>Start typing to see pagination in action. We need enough content to overflow the first page.</p>').join('')}
    `,
        editorProps: {
            attributes: {
                class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl focus:outline-none w-full max-w-none',
            },
        },
        immediatelyRender: false,
        onUpdate: () => {
            debouncedUpdate()
        },
        onCreate: () => {
            debouncedUpdate()
        }
    })

    // Measurement Effect
    useEffect(() => {
        if (!editorRef.current) return

        const measureBlocks = () => {
            const element = editorRef.current!
            const editorEl = element.querySelector('.ProseMirror')
            if (!editorEl) return

            const children = Array.from(editorEl.children) as HTMLElement[]

            const blocks: MeasuredBlock[] = []
            let i = 0

            children.forEach((child, index) => {
                if (['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'TABLE', 'BLOCKQUOTE', 'DIV', 'PRE'].includes(child.tagName)) {
                    blocks.push({
                        index: i,
                        height: child.offsetHeight,
                        top: child.offsetTop,
                        element: child
                    })
                    i++
                }
            })

            // IMPORTANT: We must NOT set measurements if they haven't changed deep, 
            // but for simple overlay logic we rely on react diff.
            setMeasurements(blocks)

            // Calculate Page Breaks using extracted pure logic
            const { breaks, visualBreaks } = calculatePageBreaks(blocks) // Destructure new result

            // Logic Check: Did the Gaps (physical breaks) change?
            const breaksChanged = JSON.stringify(breaks) !== JSON.stringify(pageBreaks)

            // Logic Check: Did the Overlay lines change? (e.g. text shifts)
            // We always update the overlay lines to be safe for latest measurements
            setVisualOverlayBreaks(visualBreaks)

            if (breaksChanged) {
                setPageBreaks(breaks)
                if (editor) {
                    editor.commands.setPageBreaks(breaks)
                    setTimeout(() => {
                        setUpdateTrigger(prev => prev + 1)
                    }, 0)
                }
            }
        }

        const timer = setTimeout(measureBlocks, 0)

        // Add Resize Listener to trigger re-measurement when window size changes
        const handleResize = () => {
            debouncedUpdate()
        }
        window.addEventListener('resize', handleResize)

        return () => {
            clearTimeout(timer)
            window.removeEventListener('resize', handleResize)
        }
    }, [updateTrigger, editor, debouncedUpdate]) // keeping pageBreaks out of dependency to rely on updateTrigger loop

    return (
        <div className="flex flex-col gap-8 w-full max-w-5xl mx-auto py-12">
            <div className="flex justify-between items-center bg-white p-4 rounded shadow sticky top-0 z-50">
                <h1 className="text-2xl font-bold text-gray-800">Tiptap Pagination</h1>
                <div className="flex gap-2">
                    <button onClick={() => editor?.chain().focus().toggleBold().run()} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">B</button>
                    <button onClick={() => editor?.chain().focus().toggleItalic().run()} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">I</button>
                    <button onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">H1</button>
                    <button onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">
                        Insert Table
                    </button>
                </div>
            </div>

            <div className="relative">
                {/* Page Backgrounds (Rendered Behind) */}
                <div className="absolute inset-0 z-0 flex flex-col items-center pointer-events-none">
                    {Array.from({ length: pageBreaks.length + 1 }).map((_, i) => (
                        <div
                            key={i}
                            className="bg-white shadow-sm w-[794px] mb-[96px] last:mb-0"
                            style={{
                                height: `${PAGE_HEIGHT}px`,
                                marginTop: i === 0 ? 0 : `${GAP_HEIGHT - 96}px`
                            }}
                        />
                    ))}
                </div>

                {/* Page Breaks Overlay */}
                <div className="absolute inset-0 z-20 pointer-events-none">
                    {/* Map direct Y positions from the algorithm */}
                    {visualOverlayBreaks.map((yPos, i) => (
                        <PageBreak key={i} top={yPos} />
                    ))}
                </div>

                <div ref={editorRef} className="relative z-10">
                    <EditorContent editor={editor} />
                </div>
            </div>

        </div>
    )
}

export default Editor;


