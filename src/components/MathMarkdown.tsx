import React, { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  latex,
  displayMode = false,
  className = '',
}) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      return '';
    }
  }, [latex, displayMode]);

  if (!html) {
    return (
      <code className={`font-mono-code text-sm ${className}`}>{latex}</code>
    );
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

function renderInlineSegments(text: string, keyPrefix: string): React.ReactNode[] {
  // Match $$...$$, $...$, **...**, `...`
  const tokenRegex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*]+\*\*|`[^`\n]+`)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('$$') && token.endsWith('$$')) {
      const expr = token.slice(2, -2).trim();
      nodes.push(
        <span key={key} className="my-2 block overflow-x-auto">
          <MathFormula latex={expr} displayMode />
        </span>,
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const expr = token.slice(1, -1).trim();
      nodes.push(<MathFormula key={key} latex={expr} displayMode={false} />);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--text-primary)]">
          {renderInlineSegments(token.slice(2, -2), `${key}-b`)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="font-mono-code rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[0.85em] text-[var(--accent-wolfram)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

interface MathMarkdownProps {
  content: string;
  isStreaming?: boolean;
}

export const MathMarkdown: React.FC<MathMarkdownProps> = ({
  content,
  isStreaming = false,
}) => {
  const blocks = useMemo(() => {
    // Preserve $$ ... $$ multiline blocks while splitting lines
    const normalized = content.replace(/\r\n/g, '\n');
    const lines = normalized.split('\n');
    const result: Array<
      | { type: 'h3'; text: string }
      | { type: 'math'; latex: string }
      | { type: 'ul'; items: string[] }
      | { type: 'ol'; items: string[] }
      | { type: 'p'; text: string }
    > = [];

    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();
      if (!line) {
        i++;
        continue;
      }

      // Multiline $$ block
      if (line.startsWith('$$')) {
        if (line.endsWith('$$') && line.length > 4) {
          result.push({ type: 'math', latex: line.slice(2, -2).trim() });
          i++;
          continue;
        }
        const mathLines = [line.slice(2)];
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          mathLines.push(lines[i].trim().slice(0, -2));
          i++;
        }
        result.push({ type: 'math', latex: mathLines.join('\n').trim() });
        continue;
      }

      if (line.startsWith('### ')) {
        result.push({ type: 'h3', text: line.slice(4).trim() });
        i++;
        continue;
      }
      if (line.startsWith('## ')) {
        result.push({ type: 'h3', text: line.slice(3).trim() });
        i++;
        continue;
      }

      if (/^[-*]\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        result.push({ type: 'ul', items });
        continue;
      }

      if (/^\d+\.\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        result.push({ type: 'ol', items });
        continue;
      }

      const paraLines = [line];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('$$') &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      result.push({ type: 'p', text: paraLines.join(' ') });
    }

    return result;
  }, [content]);

  return (
    <div className="space-y-3 text-[15px] leading-[1.65] text-[var(--text-primary)]">
      {blocks.map((block, index) => {
        const isLast = index === blocks.length - 1;
        if (block.type === 'h3') {
          return (
            <h4
              key={index}
              className="text-balance pt-2 first:pt-0 text-[14px] font-semibold tracking-tight text-[var(--accent-hydrogen)]"
            >
              {renderInlineSegments(block.text, `h-${index}`)}
            </h4>
          );
        }
        if (block.type === 'math') {
          return (
            <div
              key={index}
              className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
            >
              <MathFormula latex={block.latex} displayMode />
            </div>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={index} className="space-y-1.5 pl-4 text-pretty">
              {block.items.map((item, liIdx) => (
                <li key={liIdx} className="relative pl-3 before:absolute before:left-0 before:top-[0.65em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[var(--accent-hydrogen)]">
                  {renderInlineSegments(item, `ul-${index}-${liIdx}`)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={index} className="space-y-1.5 pl-5 list-decimal text-pretty marker:font-medium marker:text-[var(--accent-hydrogen)]">
              {block.items.map((item, liIdx) => (
                <li key={liIdx} className="pl-1">
                  {renderInlineSegments(item, `ol-${index}-${liIdx}`)}
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={index} className="text-pretty text-[var(--text-primary)]">
            {renderInlineSegments(block.text, `p-${index}`)}
            {isStreaming && isLast && <span className="stream-caret" aria-hidden="true" />}
          </p>
        );
      })}
      {isStreaming && blocks.length === 0 && (
        <p className="text-[var(--text-secondary)]">
          Hydrogen이 풀이를 정리하는 중입니다
          <span className="stream-caret" aria-hidden="true" />
        </p>
      )}
    </div>
  );
};
