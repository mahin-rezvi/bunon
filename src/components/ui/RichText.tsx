/** Renders our tiny content format (blank-line paragraphs, "## " headings) without HTML injection. */
export function RichText({ text, className = "prose-saree" }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {text.split(/\n\s*\n/).map((block, i) =>
        block.startsWith("## ") ? <h2 key={i}>{block.slice(3).trim()}</h2> : <p key={i}>{block.trim()}</p>,
      )}
    </div>
  );
}
