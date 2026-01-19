// Declare module to add commands to Tiptap
declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        pageGap: {
            setPageBreaks: (breaks: { breakBeforeIndex: number }[]) => ReturnType
        }
    }
}

import { Extension } from '@tiptap/core'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { Plugin, PluginKey } from '@tiptap/pm/state'

export interface PageGapOptions {
    breaks: { breakBeforeIndex: number }[];
}

export const PageGapExtension = Extension.create<PageGapOptions>({
    name: 'pageGap',

    addOptions() {
        return {
            breaks: [],
        }
    },

    addStorage() {
        return {
            breaks: [],
        }
    },

    // We can use commands to update the storage/state dynamically
    addCommands() {
        return {
            setPageBreaks: (breaks: { breakBeforeIndex: number }[]) => ({ editor }) => {
                (editor.storage as any).pageGap.breaks = breaks;
                // Force a re-render of decorations by dispatching a transaction
                // We use a meta property to signal this plugin to update
                const tr = editor.state.tr.setMeta('pageGapUpdate', true);
                editor.view.dispatch(tr);
                return true;
            }
        }
    },

    addProseMirrorPlugins() {
        const editor = this.editor;

        return [
            new Plugin({
                key: new PluginKey('pageGap'),
                state: {
                    init() {
                        return DecorationSet.empty
                    },
                    apply: (tr, oldSet) => {
                        // Force update if meta flag is set
                        if (tr.getMeta('pageGapUpdate')) {
                            // We need to access the plugin instance to call getDecorations?
                            // No, we can just run the logic here or in 'decorations' prop.
                            // Best practice: 'apply' updates state. 'decorations' reads state.
                            // But we need the 'doc' to Calculate.

                            // We'll store a simple version number or just return a special value
                            // that triggers re-calc in 'decorations'? No, 'decorations' takes state.

                            // Let's create the DecorationSet here in apply.
                            return createDecorations(tr.doc, (editor.storage as any).pageGap.breaks)
                        }

                        // Map existing decorations if content changes
                        return oldSet.map(tr.mapping, tr.doc)
                    }
                },
                props: {
                    decorations(state) {
                        return this.getState(state)
                    },
                },
            }),
        ]
    },

    // Helper to generate decorations
    // Note: We need access to the storage here. The `this` context in addProseMirrorPlugins 
    // might not have direct access to `this.editor.storage` depending on binding.
    // Tiptap binds `addProseMirrorPlugins` with the extension instance context.

    // HOWEVER, the logic above is cleaner if we move the decoration generation inside the Plugin 
    // but the Plugin logic is pure ProseMirror. It doesn't know about Tiptap storage easily unless passed.
    // Let's refactor: The plugin state 'apply' needs to read from the editor storage.
    // But `apply` is a static-like reducer.

    // Better approach: Pass the storage reference or use the `editor` instance available in `addProseMirrorPlugins` scope.
})

function createDecorations(doc: any, breaks: number[]) {
    const decorations: Decoration[] = [];
    const breakIndices = new Set(breaks);

    let blockIndex = 0;

    doc.descendants((node: any, pos: number) => {
        if (node.isBlock) {
            // Check if this block index is in our break list
            if (breakIndices.has(blockIndex)) {
                decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                        class: 'is-page-start',
                    })
                );
            }
            blockIndex++;
            return false; // Don't descend into blocks (assume flat list of top-level blocks for pagination? Wait.)
            // The DOM measurement looks at *direct children* of ProseMirror.
            // So we should only count top-level blocks.
        }
    });

    return DecorationSet.create(doc, decorations);
}
