import tseslint from "typescript-eslint";

const noComments = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: { noComment: "Comentários não são permitidos. Use nomes e tipos expressivos." },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === "Shebang") continue;
          if (/^\s*(eslint|@ts-|istanbul|c8|v8)\b/.test(comment.value)) continue;
          context.report({ loc: comment.loc, messageId: "noComment" });
        }
      },
    };
  },
};

export default tseslint.config(
  { ignores: ["dist", "node_modules", "plan", "web"] },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,mjs,cjs,js}"],
    plugins: { local: { rules: { "no-comments": noComments } } },
    rules: { "local/no-comments": "error" },
  },
);
