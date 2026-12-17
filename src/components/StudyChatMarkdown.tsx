import { normalizeLegacyLatex } from "@/components/ProtectedMarkdown";
import rehypeKatex from "rehype-katex";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
export default function StudyChatMarkdown({ children }: { children: string }) {
  return (
    <div className="chat-markdown min-w-0 max-w-full text-sm leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children: content }) => (
            <h1 className="mb-3 mt-1 text-lg font-semibold leading-tight">{content}</h1>
          ),
          h2: ({ children: content }) => (
            <h2 className="mb-2 mt-4 text-base font-semibold leading-tight">{content}</h2>
          ),
          h3: ({ children: content }) => (
            <h3 className="mb-2 mt-4 text-sm font-semibold leading-tight">{content}</h3>
          ),
          p: ({ children: content }) => <p className="my-2 leading-relaxed">{content}</p>,
          ul: ({ children: content }) => (
            <ul className="my-2 list-disc space-y-1 pl-5">{content}</ul>
          ),
          ol: ({ children: content }) => (
            <ol className="my-2 list-decimal space-y-1 pl-5">{content}</ol>
          ),
          li: ({ children: content }) => <li className="leading-relaxed">{content}</li>,
          code: ({ children: content }) => (
            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.85em]">
              {content}
            </code>
          ),
          pre: ({ children: content }) => (
            <pre className="my-3 max-w-full overflow-x-auto overscroll-x-contain rounded-md border border-border bg-secondary/50 p-3 text-xs">
              {content}
            </pre>
          ),
          table: ({ children: content }) => (
            <div className="my-3 max-w-full overflow-x-auto overscroll-x-contain rounded-md border border-border">
              <table className="w-full border-collapse text-xs">{content}</table>
            </div>
          ),
          th: ({ children: content }) => (
            <th className="border-b border-border bg-secondary/60 px-2 py-1.5 text-left font-semibold">
              {content}
            </th>
          ),
          td: ({ children: content }) => (
            <td className="border-b border-border px-2 py-1.5 align-top">{content}</td>
          ),
        }}
      >
        {normalizeLegacyLatex(children.replace(/<br\s*\/?>/gi, " · "))}
      </ReactMarkdown>
    </div>
  );
}
