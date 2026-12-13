import { tokenizeCode } from './code-tokens';

const kinds = (source: string, comments: string[]) =>
  tokenizeCode(source, comments)
    .filter((t) => t.kind !== 'text')
    .map((t) => `${t.kind}:${t.text}`);

describe('tokenizeCode', () => {
  it('keeps the text exactly, even half-streamed', () => {
    for (const source of ['print("hi', 'const x = `a${b}', '/* open', 'x = 1 # note\ny', '']) {
      expect(tokenizeCode(source, ['//', '#']).map((t) => t.text).join('')).toBe(source);
    }
  });

  it('marks keywords, calls, strings, numbers and comments', () => {
    expect(kinds('for line in open("f.txt"):  # read\n    print(line, 2)', ['#'])).toEqual([
      'cmd:for',
      'cmd:in',
      'var:open',
      'str:"f.txt"',
      'comment:# read',
      'var:print',
      'flag:2',
    ]);
  });

  it("doesn't read C's #include as a comment when # isn't a comment marker", () => {
    expect(kinds('#include <stdio.h> // io', ['//'])).toEqual(['comment:// io']);
  });

  it('handles block comments and SQL line comments', () => {
    expect(kinds('/* a */ SELECT 1 -- b', ['--'])).toEqual(['comment:/* a */', 'cmd:SELECT', 'flag:1', 'comment:-- b']);
  });
});
