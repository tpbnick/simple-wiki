# References

Add numbered footnote citations that automatically populate a **References** section at the bottom of the article.

## Inline citations (recommended)

Embed the source text directly inside the citation marker. Numbers are assigned automatically in order of appearance:

```markdown
Einstein published special relativity in 1905.[^: [On the Electrodynamics of Moving Bodies](https://example.com)]
```

Use the **Reference** button in the editor toolbar to insert an inline citation.

## Paired markers

Place `[^]` markers in the article body and matching `[^]:` definitions at the bottom of the page:

```markdown
First claim.[^] Second claim.[^]

[^]: First source
[^]: Second source
```

Markers and definitions are paired automatically by order of appearance without manual numbering.

## Supported source formats

- Plain text: `[^: Published in Nature, 2020]`
- External link: `[^: [Article title](https://example.com)]`
- Internal wiki link: `[^: [[Related Page]]]`

## Rendered behavior

Selecting an inline citation number scrolls smoothly to the corresponding entry in the **References** section and highlights it briefly.

The **References** heading is rendered only when a page contains at least one citation.

## Usage guidance

- Use inline `[^: ...]` markers for occasional citations.
- Use paired `[^]` / `[^]:` definitions to keep dense prose clean when citing many sources.
- Both formats can be combined on the same page.
