/** Split SQL on semicolons while keeping dollar-quoted bodies (DO $$ ... $$) intact. */
export function splitSqlStatements(sql: string) {
  const statements: string[] = [];
  let current = "";
  let i = 0;
  let inSingle = false;
  let dollarTag: string | null = null;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (dollarTag) {
      if (sql.startsWith(dollarTag, i)) {
        current += dollarTag;
        i += dollarTag.length;
        dollarTag = null;
        continue;
      }
      current += ch;
      i += 1;
      continue;
    }

    if (inSingle) {
      current += ch;
      if (ch === "'" && next === "'") {
        current += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      current += ch;
      i += 1;
      continue;
    }

    if (ch === "$") {
      const match = sql.slice(i).match(/^\$[A-Za-z0-9_]*\$/);
      if (match) {
        dollarTag = match[0];
        current += dollarTag;
        i += dollarTag.length;
        continue;
      }
    }

    if (ch === "-" && next === "-") {
      const end = sql.indexOf("\n", i);
      const line = end === -1 ? sql.slice(i) : sql.slice(i, end + 1);
      current += line;
      i += line.length;
      continue;
    }

    if (ch === ";") {
      const trimmed = current.trim();
      if (trimmed.replace(/--.*$/gm, "").trim().length > 0) {
        statements.push(trimmed);
      }
      current = "";
      i += 1;
      continue;
    }

    current += ch;
    i += 1;
  }

  const trimmed = current.trim();
  if (trimmed.replace(/--.*$/gm, "").trim().length > 0) {
    statements.push(trimmed);
  }
  return statements;
}
