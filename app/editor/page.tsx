import Editor from "@/components/Editor";
import PageContainer from "@/components/PageContainer";

export default function EditorPage() {
    return (
        <div className="flex flex-col h-full bg-gray-100 overflow-hidden">
            <header className="p-4 border-b bg-white shadow-sm z-20">
                <h1 className="text-xl font-bold">Document Editor</h1>
            </header>
            <main className="flex-1 overflow-auto p-8 flex justify-center">
                <PageContainer>
                    <Editor />
                </PageContainer>
            </main>
        </div>
    );
}
