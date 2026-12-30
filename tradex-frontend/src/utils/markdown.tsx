import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const cleaned = text.replace(/<\/?span[^>]*>/gi, '');
  const parts = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[12px] text-indigo-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function renderMarkdownBlocks(content: string): React.ReactNode {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const nodes: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const flushList = (keySuffix: number) => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      nodes.push(
        <ol key={`ol-${keySuffix}`} className="my-1.5 list-decimal space-y-1 pl-5">
          {listItems}
        </ol>
      );
    } else {
      nodes.push(
        <ul key={`ul-${keySuffix}`} className="my-1.5 list-disc space-y-1 pl-5">
          {listItems}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList(idx);
      return;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushList(idx);
      nodes.push(
        <p key={`h-${idx}`} className="mt-2 mb-1 font-bold text-slate-900">
          {renderInline(headingMatch[2])}
        </p>
      );
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listType && listType !== 'ul') flushList(idx);
      listType = 'ul';
      listItems.push(<li key={`li-${idx}`}>{renderInline(bulletMatch[1])}</li>);
      return;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listType && listType !== 'ol') flushList(idx);
      listType = 'ol';
      listItems.push(<li key={`li-${idx}`}>{renderInline(orderedMatch[1])}</li>);
      return;
    }

    flushList(idx);
    nodes.push(
      <p key={`p-${idx}`} className="my-1 leading-relaxed">
        {renderInline(trimmed)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-0.5">{nodes}</div>;
}
