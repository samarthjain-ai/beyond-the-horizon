/**
 * Splits the biography into readable "shots" without rewriting any of it.
 * Each page is a list of lines; every line gets its own mask reveal.
 */
export function splitBio(text: string, pageLength: number): string[][] {
  const sentences = text
    .split(/\n+|(?<=[.!?])\s+|\s+(?=•)/)
    .map((part) => part.trim())
    .filter(Boolean)
    // Keep very short fragments ("Build.", an emoji) on the same line as their neighbour.
    .reduce<string[]>((lines, part) => {
      const previous = lines[lines.length - 1];
      if (previous && part.length < 12 && previous.length + part.length < 60) {
        lines[lines.length - 1] = `${previous} ${part}`;
      } else {
        lines.push(part);
      }
      return lines;
    }, [])
    .flatMap((part) => wrap(part, pageLength));

  const pages: string[][] = [];
  let length = 0;
  for (const sentence of sentences) {
    const page = pages[pages.length - 1];
    if (page && length + sentence.length <= pageLength && page.length < 4) {
      page.push(sentence);
      length += sentence.length;
    } else {
      pages.push([sentence]);
      length = sentence.length;
    }
  }
  return pages;
}

function wrap(sentence: string, max: number): string[] {
  if (sentence.length <= max) return [sentence];
  const parts: string[] = [];
  let current = "";
  for (const word of sentence.split(/\s+/)) {
    if (current && current.length + word.length + 1 > max) {
      parts.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) parts.push(current);
  return parts;
}