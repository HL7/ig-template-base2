# Change log

Changes that may affect implementation guide authors. Template-internal clean-up is not listed.

## 1.1.1 (2026-12-09)

### Fixes

- **Artifacts page:** An artifact's title is only a link when its page is a page in the implementation guide. Any other value (e.g. a `javascript:` URL) is shown as text without a link.
- **Language redirect:** A redirect page with no languages now says so in the browser console instead of doing nothing silently. This happens when the page was built by an IG Publisher older than 3.0.10.
- **Mermaid:** Relative links in larger Mermaid diagrams no longer end at `about:blank#blocked` in Chrome. The template made them absolute while the diagram's frame was still loading, which Chrome ignored, so they did not work in sandbox mode as the Mermaid entry under 1.0.0 says.
- **Search form:** The search form's footer is now marked as the footer (`igtool="footer"`), so the IG Publisher's QA no longer reports that the page has none.

### For template authors

- `artifactsTable.json` no longer has `description` or `groupingDescription`. The artifacts table uses the HTML the IG Publisher renders for descriptions (`descriptionHtml` in `site.data.resources`, `artifactDescriptionsHtml` in `site.data.fhir.ig`).

## 1.1.0 (2026-12-09)

### Changes that may need action

- **IG Publisher 3.0.10 or later is required.** Pages load the publisher's `fhir-publisher-scripts.js`, and the artifact descriptions, the AI-friendly view and the language redirect use data that older publishers don't produce.

### Fixes

- **AI-friendly view:** The resource's JSON on `{type}-{id}.ai.html` is now escaped, in a `pre`, instead of in a CDATA section. An html page has no CDATA sections: browsers read the JSON's markup (e.g. its narrative) as html, and the IG Publisher's html check couldn't read some of these pages.
- **Requirements tables:** Filtering by category now works for statements with more than one category. Previously the categories in a cell were read as a single value, so such statements matched no category filter.

### For template authors

- The template no longer has a `config` folder or a Jekyll `_config.yml`: the IG Publisher gives Jekyll its own configuration, with the same kramdown settings, and ignores a template's `_config.yml` (the QA says so).
- Pages have no inline scripts or event handlers, and start with a content security policy on the ci-build. `AUTHOR-RULES.md` has new rules for JavaScript in the pages (rules 15 to 21).
- `lang-redirects.js` reads the languages from `<body data-langs>`. The `langs` global variable is gone.

## 1.0.0 (2026-12-02) - changes since 0.1.0 (2025-07-06)

### Changes that may need action

- **Menu dropdowns:** A dropdown item in `menu.xml` with `href='#'` is now reported as an error. Use `href='menu.html'` instead.
- **Duplicate artifact names:** Two resources in the implementation guide with the same name are now reported as an error, because they produce duplicate table of contents entries.
- **New artifacts page:** The artifacts page now uses a new sortable, filterable table, with per-column search, deep links to each group (`artifacts.html#<group>`) and filtering from URL parameters. To keep the previous list, set the new template parameter `old-artifacts` to `true`. The `globals-in-artifacts` and `term-params-in-artifacts` parameters work with both versions.
- **PlantUML:** The template no longer ships `plantuml.jar` or runs PlantUML itself. `.plantuml` files in `input/images-source` are now rendered by the IG Publisher (through the `path-image-source` parameter), so a publisher version that supports this is required.
- **Mermaid:** Mermaid was upgraded from 10.9.1 to 11.17.2 and is now loaded only on pages that contain a diagram. Diagrams render with Mermaid's `sandbox` security level, so each diagram is drawn in its own sandboxed frame and diagram click callbacks that run JavaScript no longer work. Relative links in diagrams still work.
- **Stylesheet renamed:** `cqf.css` was renamed to `liquid.css` and now only styles the Liquid-rendered knowledge artifact pages. Pages that relied on `cqf.css` styles elsewhere lose them.
- **Escaping of content:** Values taken from the implementation guide (titles, names, descriptions, ids, links) and from the translation files are now HTML-escaped when written into pages. HTML markup placed in such values now displays as text rather than being rendered. FHIR markdown fields (description, purpose and similar) are still rendered as markdown. Links supplied by the implementation guide are only used when they are `http:`, `https:`, `mailto:` or relative.
- **Status tooltips:** The standards status and maturity level tooltips no longer run their text through markdown.
- **Liquid path parameter:** The template now sets `path-liquid-template` instead of `path-liquid` for `template/liquid` and `input/liquid`, which requires a publisher version that supports it.

### New features

- **Highlighting changes:** Content marked with the `new-content` or `modified-content` classes is highlighted, now including `span`, `li`, `table` and `tr` elements. A "Highlight changes" checkbox lets readers turn highlighting on and off. The new template parameter `toggle-changes` sets whether highlighting is on when the page opens.
- **Requirements tables:** Conformance statement (requirements) tables can be filtered by actor and category. Multi-line statements render better, and translated category names are supported.
- **Terminology parameters:** The new template parameter `term-params-in-artifacts` adds the terminology expansion parameters to the artifacts page.
- **AI-friendly view:** Each artifact gets an additional `{type}-{id}.ai.html` page, and generated content is marked with `data-fhir="generated"`.
- **Additional resources:** Resource definitions (additional resources) get their own layout and are listed first on the artifacts page. Key elements are no longer shown for logical models or resource definitions, and logical models no longer show JSON and XML tabs.
- **More artifact types:** Artifact groups and page layouts were added for SubscriptionTopic, EventDefinition, Evidence, EvidenceVariable, Citation, TerminologyCapabilities, ConditionDefinition, ObservationDefinition, SpecimenDefinition and ChargeItemDefinition. All conformance resources now get the conformance table.
- **Example implementation guides:** ImplementationGuide resources included as examples in a guide now get normal pages. Only the guide's own ImplementationGuide is treated as the home page.
- **Assets folder:** `input/assets` can now be used as a page content folder alongside `input/images`.
- **Knowledge artifacts:** The Liquid templates for Library, Measure, PlanDefinition and ActivityDefinition were updated to the latest published versions, a Group template was added, and CQL syntax highlighting is now available.
- **FHIR R6:** Schemas are downloaded for R6 guides. R5 schemas now come from `hl7.org/fhir/R5`. Schema downloads are skipped when network access is prohibited.
- **Languages:** German, Swedish, Uzbek, Lithuanian and Brazilian Portuguese translations were added, with Uzbek and Lithuanian language flags. French, Russian and other existing translations were updated. Translation messages now support markdown.
- **Page footer:** Pages now show a hint of when they were built.

### Fixes

- Links to an anchor inside another tab now switch to that tab, including links within the same page.
- The language redirect now works for browsers whose preferred language is not English.
- Language messages now appear on all markdown pages.
- The release label renders again in the page header.
- The jurisdiction flag is taken from the shared root rather than the language folder.
- Resource table column spans, empty example counts, duplicate "all" tab labels and the additional resource examples tab were corrected.
- The search page is translated and its title is escaped correctly.
- Heading levels, broken HTML and several accessibility issues were corrected across layouts.
- The validation outcome file no longer ends with an empty entry that the publisher could not read.
- Text replacement during the build now uses UTF-8, which fixes character problems on Windows.

### For template authors

- `AUTHOR-RULES.md` describes the rules for templates on the trusted list and for child templates that build on them.
- The translation files are now checked and must not contain a DOCTYPE or entity declarations.
