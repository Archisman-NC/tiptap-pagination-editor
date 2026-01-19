export const PAGE_HEIGHT = 1122;
export const MARGIN_TOP = 96;
export const MARGIN_BOTTOM = 96;
export const CONTENT_HEIGHT = PAGE_HEIGHT - MARGIN_TOP - MARGIN_BOTTOM;

export interface MeasuredBlock {
    index: number;
    height: number;
    top: number;
    element: HTMLElement;
}

export interface PageBreakData {
    page: number; // 1-based page number
    breakBeforeIndex: number; // The index of the block *before* which the break occurs
}

export interface CalculationResult {
    breaks: PageBreakData[];
    visualBreaks: number[]; // Absolute Top positions for overlay lines
}

export const calculatePageBreaks = (blocks: MeasuredBlock[]): CalculationResult => {
    const breaks: PageBreakData[] = [];
    const visualBreaks: number[] = [];

    let currentPageHeight = 0;
    let currentPage = 1;

    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];

        // Check if adding this block exceeds the content height
        if (currentPageHeight + block.height > CONTENT_HEIGHT) {
            // Block overflows.
            // Decision: Push (Gap) or Flow (Split)?

            // If we are not at the top of the page, we Push this block to the next page
            // to give it a clean start (unless it fits in the remainder, but here it overflowed).
            // This creates a Gap.
            if (currentPageHeight > 0) {
                breaks.push({
                    page: currentPage,
                    breakBeforeIndex: block.index
                });

                // Gap Break visual position: Above the block (in the gap).
                // The gap is created by margin-top. block.top includes it?
                // Actually, block.top is absolute Y. The gap is physically rendered.
                // The visual separator is in the middle of the gap: block.top - 96.
                visualBreaks.push(block.top - 96);

                currentPage++;
                currentPageHeight = 0; // Reset for new page
            }

            // Now handle the block itself.
            // It starts at `currentPageHeight` (which is 0 now).

            // If the block is taller than a single page, we need internal visual breaks.
            let remainingHeight = block.height;
            let internalOffset = CONTENT_HEIGHT; // First break is one full page down

            while (remainingHeight > internalOffset) {
                // Add an internal visual break
                // Position is absolute relative to block top
                visualBreaks.push(block.top + internalOffset);

                currentPage++;
                // Check next page slice
                internalOffset += CONTENT_HEIGHT;
            }

            // Update height for the final chunk remainder
            // e.g. Height 2000. Page 930.
            // 1. Break at 930. Remainder 1070.
            // 2. Break at 1860. Remainder 140.
            // Final page height = 140.
            // Wait. Logic above:
            // internalOffset starts at 930.
            // 2000 > 930 -> Break. Next offset 1860.
            // 2000 > 1860 -> Break. Next offset 2790.
            // 2000 < 2790 -> Stop.
            // currentHeight = block.height % CONTENT_HEIGHT ? 
            // 2000 - 1860 = 140. Correct.
            // But wait, what if block height was exact multiple? 1860.
            // 1860 > 930 -> Break. Next 1860.
            // 1860 > 1860 -> False. Stop.
            // currentHeight = 1860 - 930 = 930? No.
            // We need to properly calculate the remaining height on the *current* page.

            // If we started at 0:
            // The block ends at `block.height`.
            // The last page started at `floor(height/content) * content`.
            // The height on last page is `height % content`.

            // If height % content === 0, it fills the page exactly, and next block starts new page.
            // So currentPageHeight should be CONTENT_HEIGHT (and loop continues, next block overflows -> break).

            const filledPages = Math.floor(block.height / CONTENT_HEIGHT);
            const remainder = block.height % CONTENT_HEIGHT;

            if (remainder === 0) {
                currentPageHeight = CONTENT_HEIGHT;
                // Actually if it fills exactly, we are at bottom. Next block will trigger overflow (correct).
            } else {
                currentPageHeight = remainder;
            }

        } else {
            currentPageHeight += block.height;
        }
    }

    return { breaks, visualBreaks };
};

