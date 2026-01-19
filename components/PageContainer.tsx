import React, { ReactNode } from "react";

interface PageContainerProps {
    children: ReactNode;
}

const PageContainer: React.FC<PageContainerProps> = ({ children }) => {
    return (
        <div
            className="bg-white shadow-lg mx-auto flex flex-col"
            style={{
                width: "794px",
                minHeight: "1122px",
                padding: "96px",
            }}
        >
            {children}
        </div>
    );
};

export default PageContainer;
