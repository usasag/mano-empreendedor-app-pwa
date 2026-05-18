## graphify

This project has a graphify knowledge graph at graphify-out/.

Rules:
- Before answering architecture or codebase questions, read graphify-out/GRAPH_REPORT.md for god nodes and community structure
- If graphify-out/wiki/index.md exists, navigate it instead of reading raw files
- After modifying code files in this session, run `graphify update .` to keep the graph current (AST-only, no API cost)

## translation

- Always use the translation system to translate strings
- Do not use the translation system to translate strings that are not meant to be translated such as names, titles, etc.
- Always look for context before translating individual words.
- Translations are always from PT-BR to EN-US, don't search for other languages.

## deployment

- The project uses Firebase to deploy.
- NEVER deploy without asking first.
- To deploy, run `firebase deploy`.
- To deploy a preview, run `firebase deploy --only hosting:preview`.
