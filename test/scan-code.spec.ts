import { auditErrorHandling, scanCode } from "../src";

const mask = (code: string): string => scanCode(code).masked;

describe("*** Testing scanCode ***", () => {
  it("masks comments and string contents, keeping quotes, offsets and lines", () => {
    expect(mask('const a = "x // y"; // c')).toBe('const a = "      ";     ');
    expect(mask("a('it\\'s', \"q\");")).toBe("a('     ', \" \");");
    expect(mask("/* one\r\n two */ b")).toBe("      \r\n        b");
    expect(mask("x // tail")).toBe("x        ");
    expect(mask("x /* open")).toBe("x        ");
    expect(mask('"open\nb')).toBe('"    \nb');
  });

  it("masks template text but not the code inside ${}", () => {
    expect(mask("t = `a ${b + `c ${d}`} e`; x")).toBe(
      "t = `  ${b + `  ${d}`}  `; x",
    );
    expect(mask("f(`${ {a: 1}.a }`)")).toBe("f(`${ {a: 1}.a }`)");
    expect(mask("t = `a\\`b`; x")).toBe("t = `    `; x");
    expect(mask("t = `open")).toBe("t = `    ");
  });

  it("tells regular expressions from divisions", () => {
    expect(mask("r = /a\\/b[/]c/g; d = x / y / z;")).toBe(
      "r = /        /g; d = x / y / z;",
    );
    expect(mask("return /x/.test(s)")).toBe("return / /.test(s)");
    expect(mask("/ab/.test(s)")).toBe("/  /.test(s)");
    expect(mask("value /re/")).toBe("value /re/");
    expect(mask("a = b\n/x/")).toBe("a = b\n/x/");
    // No closing slash: a division, and the rest of the line isn't rescanned.
    expect(mask("x = (/ab\ny = /cd/")).toBe("x = (/ab\ny = /  /");
    expect(mask("x = (/ab")).toBe("x = (/ab");
  });

  it("pairs brackets; a closer pairs with its opener past unclosed ones", () => {
    const code = "f(a[0], { b: ) }) ]";
    const { pairs } = scanCode(code);
    expect(pairs[code.indexOf("[")]).toBe(code.indexOf("]"));
    // The ")" inside the braces closes "f(" and leaves "{" unclosed.
    expect(pairs[code.indexOf("(")]).toBe(code.indexOf(")"));
    expect(pairs[code.indexOf("{")]).toBe(-1);
    expect(pairs[code.indexOf("}")]).toBe(-1);
    expect(pairs[code.lastIndexOf("]")]).toBe(-1);
  });

  it("finds the function body around an index", () => {
    const code = [
      "function f() {",
      "  const g = () => { x(); };",
      "  if (a) { y(); }",
      "  for (;;) { z(); }",
      "  class C { m() { w(); } }",
      "  const s = `${v}`;",
      "}",
      "top();",
    ].join("\n");
    const source = scanCode(code);
    const at = (text: string): number =>
      source.enclosingFunction(code.indexOf(text));
    expect(at("x()")).toBe(code.indexOf("{ x()"));
    expect(at("y()")).toBe(code.indexOf("{"));
    expect(at("z()")).toBe(code.indexOf("{"));
    expect(at("w()")).toBe(code.indexOf("{ w()"));
    expect(at("v}")).toBe(code.indexOf("{"));
    expect(at("top")).toBe(-1);
    expect(source.enclosingFunction(code.length + 5)).toBe(-1);
  });

  it("maps indexes to 1-based lines", () => {
    const source = scanCode("a\nbb\n\nc");
    expect([0, 2, 3, 5, 6].map(source.lineAt)).toEqual([1, 2, 2, 3, 4]);
  });

  it("reads a ctx.body value up to the end of its line", () => {
    const rules = (code: string): string[] =>
      auditErrorHandling(code).issues.map((i) => i.rule);
    expect(rules("ctx.body = err.stack")).toEqual(["no-stack-in-response"]);
    expect(rules("ctx.body = err.message\nlog(err.stack)")).toEqual([]);
  });
});
