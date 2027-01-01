"use client";

import { memo, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { responseBlocks, numericCell, safeResponseLink } from "../../../design-system/conversation-format";

function inline(text: string): ReactNode {
  const nodes: ReactNode[] = [];
  let previous = 0;
  for (const match of text.matchAll(/\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g)) {
    const index = match.index ?? 0;
    if (previous < index) nodes.push(text.slice(previous, index));
    const key = index;
    if (match[1]) nodes.push(<strong key={key} className="font-semibold text-ink">{match[1]}</strong>);
    else if (match[2]) nodes.push(<em key={key}>{match[2]}</em>);
    else if (match[3]) nodes.push(<code key={key} className="rounded bg-surfaceMuted px-1 font-mono text-riva-ui">{match[3]}</code>);
    else {
      const href = safeResponseLink(match[5] ?? "");
      nodes.push(href ? <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-advisor-insight underline underline-offset-2">{match[4]}</a> : <span key={key}>{match[0]}</span>);
    }
    previous = index + match[0].length;
  }
  nodes.push(text.slice(previous));
  return nodes;
}

function LabelledList({ lines, ordered }: { lines: string[]; ordered: boolean }) {
  const rows = lines.map(line => {
    const pair = line.match(/^\*\*(.+?)(?::\*\*|\*\*:)\s*(.+)$/u);
    return pair && numericCell(pair[2]!) ? { label: pair[1]!, value: pair[2]! } : null;
  });
  if (!ordered && rows.length > 1 && rows.every(row => row !== null)) {
    return (
      <dl className="conversation-statement">
        {rows.map((row, i) => (
          <div className="conversation-statement-row" key={i}>
            <dt>{inline(row!.label)}</dt>
            <dd><bdi>{row!.value}</bdi></dd>
          </div>
        ))}
      </dl>
    );
  }
  const List = ordered ? "ol" : "ul";
  return <List className={cn("ms-5 space-y-2", ordered ? "list-decimal" : "list-disc")}>{lines.map((line, i) => <li key={i}>{inline(line)}</li>)}</List>;
}

function Prose({ text }: { text: string }) {
  const result: ReactNode[] = [];
  let list: string[] = [], ordered = false, fence = false, code: string[] = [];
  const flush = (key: number) => {
    if (!list.length) return;
    result.push(<LabelledList key={`list-${key}`} lines={list} ordered={ordered} />);
    list = [];
  };
  const flushCode = (key: number) => { result.push(<pre key={`code-${key}`} className="overflow-x-auto rounded-md border border-line bg-surfaceMuted p-3 text-riva-ui" dir="ltr"><code>{code.join("\n")}</code></pre>); code = []; };
  text.split("\n").forEach((line, i) => {
    if (/^\s*```/.test(line)) { flush(i); if (fence) flushCode(i); fence = !fence; return; }
    if (fence) { code.push(line); return; }
    const item = line.match(/^\s*([-*]|\d+\.)\s+(.+)/);
    if (item) { const isOrdered = /\d/.test(item[1]!); if (list.length && ordered !== isOrdered) flush(i); ordered = isOrdered; list.push(item[2]!); return; }
    flush(i);
    if (!line.trim()) return;
    const heading = line.match(/^(#{1,6})\s+(.+)/);
    if (heading) result.push(<h3 key={i} className="font-display text-riva-card-title font-semibold leading-snug text-ink">{inline(heading[2]!)}</h3>);
    else result.push(<p key={i} className="whitespace-pre-wrap leading-relaxed">{inline(line)}</p>);
  });
  flush(text.length); if (fence) flushCode(text.length);
  return <>{result}</>;
}

export const MarkdownRenderer = memo(function MarkdownRenderer({ content, className }: { content: string; className?: string }) {
  const { t } = useI18n();
  return <div dir="auto" className={cn("min-w-0 space-y-3 break-words text-riva-body text-ink", className)}>{responseBlocks(content).map((block, i) => block.kind === "text" ? <div key={i} className="conversation-prose space-y-3"><Prose text={block.text}/></div> : <div key={i} className="conversation-table" role="region" tabIndex={0} aria-label={t("assistant.analysisTable")}><table><thead><tr>{block.headers.map((header, j) => <th scope="col" key={j}>{inline(header)}</th>)}</tr></thead><tbody>{block.rows.map((row, j) => <tr key={j}>{row.map((cell, k) => <td key={k} className={numericCell(cell) ? "conversation-number font-mono" : undefined}>{inline(cell)}</td>)}</tr>)}</tbody></table></div>)}</div>;
});
