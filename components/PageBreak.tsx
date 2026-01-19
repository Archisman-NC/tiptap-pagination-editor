import React from 'react';

interface PageBreakProps {
    top: number;
}

const PageBreak: React.FC<PageBreakProps> = ({ top }) => {
    return (
        <div
            className="absolute left-0 right-0 border-t-2 border-dashed border-gray-300 pointer-events-none select-none z-20"
            style={{ top: `${top}px` }}
            aria-hidden="true"
        >
            {/* Optional labeling or icon if desired, but keeping it minimal as per 'subtle' requirement */}
        </div>
    );
};

export default PageBreak;
