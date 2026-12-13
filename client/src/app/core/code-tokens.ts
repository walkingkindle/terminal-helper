import { Token } from './shell-tokens';

/** Keywords common to the popular languages; enough to make a snippet readable, not a full grammar. */
const KEYWORDS = new Set(
  (
    'abstract and as async await break case catch class const continue def default defer del do elif else enum ' +
    'except export extends false final finally fn for from func function go if impl implements import in interface ' +
    'is lambda let loop match mod module mut new nil none not null or package pass private protected pub public raise ' +
    'return self static struct super switch this throw throws trait true try type typeof use using val var void when ' +
    'where while with yield select insert update delete into values set join on group by order having limit ' +
    'begin end local then elseif unless until module'
  ).split(' '),
);

const STRING = /"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\.)*`?/y;
const BLOCK_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/y;
const NUMBER = /\b(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/y;
const WORD = /[A-Za-z_$][\w$]*/y;
const SPACE = /\s+/y;

/**
 * Splits a code snippet in any common language into tokens for light highlighting: comments,
 * strings, numbers, keywords and function calls. Like the shell tokenizer it never throws on
 * half-streamed input, and the concatenated token text always equals the input.
 */
export function tokenizeCode(source: string, lineComments: readonly string[]): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const at = (re: RegExp) => {
    re.lastIndex = i;
    return re.exec(source)?.[0];
  };

  while (i < source.length) {
    const marker = lineComments.find((m) => source.startsWith(m, i));
    // `#` only starts a comment at a word boundary, so C's `#include` and `a#b` aren't eaten wrongly.
    if (marker && (marker !== '#' || i === 0 || /\s/.test(source[i - 1]))) {
      const end = source.indexOf('\n', i);
      const text = source.slice(i, end === -1 ? undefined : end);
      push(tokens, 'comment', text);
      i += text.length;
      continue;
    }

    let text: string | undefined;
    if ((text = at(SPACE))) push(tokens, 'text', text);
    else if ((text = at(BLOCK_COMMENT))) push(tokens, 'comment', text);
    else if ((text = at(STRING))) push(tokens, 'str', text);
    else if ((text = at(NUMBER))) push(tokens, 'flag', text);
    else if ((text = at(WORD))) {
      const rest = source.slice(i + text.length);
      // SQL is mostly written in capitals: SELECT, WHERE.
      const keyword = KEYWORDS.has(text) || (text.length > 1 && text === text.toUpperCase() && KEYWORDS.has(text.toLowerCase()));
      const kind = keyword ? 'cmd' : /^\s*\(/.test(rest) ? 'var' : 'text';
      push(tokens, kind, text);
    } else {
      text = source[i];
      push(tokens, 'text', text);
    }
    i += text.length;
  }
  return tokens;
}

function push(tokens: Token[], kind: Token['kind'], text: string) {
  const last = tokens[tokens.length - 1];
  if (last && last.kind === kind && kind === 'text') last.text += text;
  else tokens.push({ kind, text });
}
