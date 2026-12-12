import type { ReactNode } from 'react';

function stripStrayMarkdown(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/`/g, '')
    .replace(/^#{1,6}\s+/gm, '');
}

function renderInline(line: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|`([^`]+)`|\*([^\s*](?:[^*]*?[^\s*])?)\*/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const plain = stripStrayMarkdown(line.slice(lastIndex, match.index));
      if (plain) nodes.push(plain);
    }

    const key = `${keyPrefix}-${partIdx++}`;
    if (match[1] && match[2]) {
      nodes.push(
        <a
          key={key}
          href={match[2]}
          target="_blank"
          rel="noreferrer"
          className="underline font-semibold"
          style={{ color: 'var(--accent)' }}
        >
          {stripStrayMarkdown(match[1])}
        </a>
      );
    } else if (match[3] || match[4]) {
      nodes.push(
        <strong key={key} className="font-semibold">
          {stripStrayMarkdown(match[3] ?? match[4])}
        </strong>
      );
    } else if (match[5]) {
      nodes.push(
        <span
          key={key}
          className="font-semibold px-1 rounded"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          {match[5]}
        </span>
      );
    } else if (match[6]) {
      nodes.push(
        <em key={key} className="italic">
          {stripStrayMarkdown(match[6])}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    const tail = stripStrayMarkdown(line.slice(lastIndex));
    if (tail) nodes.push(tail);
  }

  return nodes.length > 0 ? nodes : [stripStrayMarkdown(line)];
}

export function FormattedAssistantText({ text }: { text: string }) {
  const rawLines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];

  let i = 0;
  while (i < rawLines.length) {
    const line = rawLines[i].trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      i += 1;
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${i}`}
          className="border-t opacity-40 my-1"
          style={{ borderColor: 'var(--border-subtle)' }}
        />
      );
      i += 1;
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <div key={`h-${i}`} className="font-bold text-[12px] pt-0.5">
          {renderInline(headingMatch[1], `h-${i}`)}
        </div>
      );
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < rawLines.length) {
        const m = rawLines[i].trim().match(/^[-*•]\s+(.+)$/);
        if (!m) break;
        items.push(m[1]);
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${startIdx}`} className="space-y-1 pl-4 list-disc">
          {items.map((item, idx) => (
            <li key={`li-${startIdx}-${idx}`} className="leading-relaxed">
              {renderInline(item, `ul-${startIdx}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < rawLines.length) {
        const m = rawLines[i].trim().match(/^\d+[.)]\s+(.+)$/);
        if (!m) break;
        items.push(m[1]);
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${startIdx}`} className="space-y-1 pl-4 list-decimal">
          {items.map((item, idx) => (
            <li key={`li-${startIdx}-${idx}`} className="leading-relaxed">
              {renderInline(item, `ol-${startIdx}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paraLines: string[] = [];
    const startIdx = i;
    while (i < rawLines.length) {
      const cur = rawLines[i].trim();
      if (
        !cur ||
        cur.startsWith('```') ||
        /^[-*_]{3,}$/.test(cur) ||
        /^#{1,6}\s+/.test(cur) ||
        /^[-*•]\s+/.test(cur) ||
        /^\d+[.)]\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    blocks.push(
      <p key={`p-${startIdx}`} className="leading-relaxed">
        {renderInline(paraLines.join(' '), `p-${startIdx}`)}
      </p>
    );
  }

  return <div className="space-y-1.5">{blocks}</div>;
}
