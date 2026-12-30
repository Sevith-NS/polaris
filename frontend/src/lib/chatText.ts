// What an Ask Polaris answer is made of. The model writes Markdown now and then:
// bold and bullets are kept, a heading loses its hash marks, a table row becomes
// its cells, a link its text. The caller draws the parts as React text, never as HTML.

export type ChatLine = { kind: 'text' | 'bullet' | 'heading'; parts: { text: string; bold: boolean }[] };

const BULLET = /^\s*[-*•]\s+/;
const HEADING = /^\s{0,3}#{1,6}(\s+|$)/;
const TABLE_ROW = /^\s*\|/;
/** The row of dashes under a table's header, also while it is still arriving. */
const TABLE_RULE = /^(?=.*\|)[\s|:-]+$/;
// A link or picture. The second one is a link at the end of the text that hasn't fully arrived.
const LINK = /!?\[([^\]\n]+)\]\((?:[^()\s]|\([^()\s]*\))*(?:\s+"[^"]*")?\)/g;
const LINK_ARRIVING = /!?\[([^\]\n]+)\]\((?:https?:)?[^)\s]*$/;

const cells = (row: string) =>
  row.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim() || '–').join(' · ');

function partsOf(line: string): ChatLine['parts'] {
  const parts = line.split(/\*\*(.+?)\*\*/g).map((text, i) => ({ text, bold: i % 2 === 1 }));
  // Bold that has opened but not closed yet: the end of the text is still arriving.
  const last = parts[parts.length - 1];
  const open = last.text.match(/^(|.*[\s(])\*\*(?!\s)(.*?)\*?$/);
  if (open) parts.splice(-1, 1, { text: open[1], bold: false }, { text: open[2], bold: true });
  return parts.filter((p) => p.text);
}

export function readChatText(text: string): ChatLine[] {
  return text.split('\n').filter((line) => !TABLE_RULE.test(line)).map((raw) => {
    const line = raw.replace(LINK, '$1').replace(LINK_ARRIVING, '$1');
    if (TABLE_ROW.test(line)) return { kind: 'text', parts: partsOf(cells(line)) };
    if (HEADING.test(line)) return { kind: 'heading', parts: partsOf(line.replace(HEADING, '').replace(/\s+#+\s*$/, '')) };
    if (BULLET.test(line)) return { kind: 'bullet', parts: partsOf(line.replace(BULLET, '')) };
    return { kind: 'text', parts: partsOf(line) };
  });
}
