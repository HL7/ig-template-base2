# Rules for authors of trusted IG templates

Dec 4, 2026 · @Grahame Grieve

A template on the trusted list can run code on the ci-build: its ant scripts and its pre-process transforms. Its JavaScript also runs in the browser of everyone who reads the IGs built with it, on build.fhir.org and hl7.org. Anyone can build a child template on top of a trusted one, and that child isn't trusted. It can't add code, but it can replace any of your files that has a harmless extension. These rules keep a trusted template safe to build on.

## Where code lives

1. **Put everything your scripts run or read as configuration in `scripts/`.** That means ant files, stylesheets, jars and data files such as `groupings.txt`. The publisher treats every file in `scripts/` as active content, so an untrusted child can't add or replace anything there.
2. **Register every ant file.** The main file goes in `script`, and every file it imports, directly or indirectly, goes in `otherScripts`.
3. **Stylesheets are `.xslt`, never `.xml`.** `xsl:include` and `xsl:import` name only other `.xslt` files in `scripts/`.
4. **Executables (jars etc.) live in `scripts/`** under fixed names, and run with fixed arguments.

## Files outside scripts/

5. **Anything outside `scripts/` can be replaced by a child template**: `content/`, `includes/`, `layouts/`, `data/`, `translations/` and so on. Treat these files as page content only: copy them, or pass them to a stylesheet as text. Never import, run or `eval` them, never load them as ant properties, and never let them choose a target, file or URL.

## IG content is hostile

6. **Anyone can write an IG**, so nothing derived from its content (the ImplementationGuide resource, its pages, files generated from them) may reach an `<exec>` or `<java>` argument, a `<get>` URL or destination, a file path outside the template and temp folders, or JavaScript `eval`. The only exceptions are rules 7, 8 and 11.
7. **A file name taken from IG content must pass a strict check.** Match it against a pattern of the characters you expect: ASCII letters, digits, `.`, `-` and `_`, no more than 100 characters, and not starting with `.`. If it doesn't match, stop with an error; don't try to clean it up. Use it only for a file in a folder of your own under temp, and check that the resolved path is still inside that folder.
8. **Only `<loadproperties>` a file built from IG content when your stylesheet fixes every property name,** escapes newlines and `\` in the values, and the values are used only as text.
9. **Inline `<script>` and `<scriptdef>` JavaScript in an ant file only joins strings and sets properties.** It never evaluates content. (For JavaScript in the pages, see rules 15 to 21.)
10. **Protect your scripts against variable injection.** Variable injection is when a value your script picks up from the IG or from a child template (a file name, an id, a link, a parameter) is pasted into something that is read again later: a properties file, an XML file, a command line, a URL or a file path. If the value contains characters that mean something there, it changes what the script does instead of just being data. For example:
    - A newline in a value written to a properties file adds new properties of the IG's choosing.
    - `../` in a value used as a file name reaches files outside the folder you meant.
    - A space or quote in a value pasted into `<arg line="...">` adds new command-line arguments.
    - `&`, `<` or a `DOCTYPE` in a value pasted into XML adds markup, or makes the parser read other files.
    - `${...}` in a value that ant reads as a property is expanded into another property's value.

    To protect against it:
    - Check every such value against a strict pattern of the characters you expect (as in rule 7), and stop with an error if it doesn't match. Don't try to clean it up.
    - Pass values as separate arguments (`<arg value="..."/>`, `<param>` on `<xslt>`), never by pasting them into a larger string such as `<arg line="..."/>` or stylesheet text.
    - Escape a value for wherever it ends up: XML-escape it for XML, URL-encode it for a URL.
    - Before using a value in a file path, check that the resolved path is still inside the template or temp folder.
11. **Files and downloads a template is designed to produce for the IG.** Some templates must name a file, or part of a download URL, from IG content (for example the HL7 template's proposed Jira specification file and its package list). This is allowed when:
    - the value is checked against a strict pattern as in rule 7, except that a URL path may also contain `/`, provided it has no `..` or `//`;
    - a file written outside temp goes only in the IG root, with a fixed prefix and extension (for example `FHIR-<name>.xml`);
    - the value goes only into the path of a URL whose scheme and host are fixed (for example `https://github.com/HL7/JIRA-Spec-Artifacts/raw/master/xml/<name>.xml` or `http://hl7.org/<path>/package-list.json`), and `ig.networkprohibited` is honoured;
    - the download is optional: if the value doesn't match, or the download fails, the script skips the download and the build continues.

## Pre-process transforms

12. **Name only your own `.xslt` files in a `pre-process` `transform`.** A transform produces its main output and nothing else: the publisher refuses `xsl:result-document`, and blocks reading files and fetching URLs.

## Jekyll

13. **No Jekyll plugins or configuration.** The IG Publisher gives Jekyll its own configuration (the kramdown settings `toc_levels: 1..3`, `smart_quotes` and `typographic_symbols` that the templates used), and Jekyll reads nothing else: Jekyll's configuration can run code even in safe mode. A `_config.yml` in your template is ignored (the QA says so), and one in an IG stops the ci-build. `_plugins/` and a `Gemfile` or `gems.rb` are ignored or refused. Jekyll runs with `--safe` and a fixed `--source`, and doesn't follow symlinks. Nothing your template puts in the output may be a file that a web server runs or reads as its configuration (`.php`, `.asp`, `.aspx`, `.shtml`, `.jsp`, `.cgi`, `web.config`, `.htaccess`, `.user.ini` and so on): the publisher stops any build that has one. The publication process writes its own redirect files after the build.

## Pages built with Liquid

14. **Escape what you put into HTML.** Your layouts and includes build pages from values that come from the IG: titles, names, descriptions, ids, links and the data files in `_data`. If a value is written into the page as it is, any HTML or script in it becomes part of the page. Anyone who reads it then runs that script on build.fhir.org or hl7.org (this is called cross-site scripting). So escape every value for where it goes:
    - Text in the page or in an attribute: `{{ value | escape }}`. Always quote attributes, e.g. `title="{{ value | escape }}"`.
    - Part of a URL: `{{ value | url_encode }}`. A whole link the IG supplies should only be used if it starts with `http://`, `https://`, `mailto:` or a relative path, never `javascript:` (the publisher refuses a `javascript:` link anywhere in a page, see rule 19).
    - For a script: put the value in an escaped `data-` attribute (`data-name="{{ value | escape }}"`) and read it from the script. Don't paste it into the script text, even with `jsonify`, which doesn't stop a value ending the `<script>` block early.
    - Never use a value to choose what to include (`{% include {{ value }} %}`).
    - An `{% include %}` may name a file built from values the publisher or the template itself sets, such as the page's intro or notes include, the language code or the format. Never build an include name from a value the IG supplies directly. Jekyll `--safe` keeps includes inside `_includes`.
    - **Kramdown is not trusted.** Jekyll's `markdownify` (kramdown) makes `javascript:` links and event handlers from plain markdown, e.g. `[x](javascript:...)` and `{: onclick="..."}`, so a value with no HTML in it can still become script. `markdownify` is only allowed where its output goes straight into a page (a layout or include that produces HTML), because the publisher checks the page after Jekyll and refuses that script. FHIR markdown values (descriptions, purpose, copyright and so on) may be passed to `markdownify` there without escaping; say so in a comment beside the value. Never use `markdownify` for anything that goes into data that is processed further: `_data`, a `.js` or `.json` file, or a value a script reads (rules 20 and 21).
    - Escape the data your template supplies too, such as the `translations/` strings: a child template can replace them. Use `escape_once` where a value may already hold entities such as `&amp;`.

    Leave a value unescaped only if it is meant to be HTML that the publisher has already produced (such as a rendered narrative or fragment), and say so in a comment beside it.

## JavaScript in the pages

The publisher checks every page the IG produces (after Jekyll) and refuses script that didn't come from a trusted template or from the publisher itself. On the ci-build that stops the build. These rules are what it checks, and what it can't check for you.

15. **No inline scripts.** Every `<script>` that runs has a `src`. A `<script>` with JavaScript in it is refused, whoever wrote it. Data blocks (`type="application/json"`, `application/ld+json`, `text/plain`) are fine, since the browser doesn't run them.
16. **Scripts are `.js` files in your `content/` folder.** On the ci-build a page may only load a script that is exactly the file in your released template, or one of the publisher's own. A child template (or an IG) that replaces one of your scripts with its own content has a script that won't load. Scripts from other hosts are refused, except the few the publisher allows: a few on hl7.org, and Google Analytics as `https://www.googletagmanager.com/gtag/js?id=G-...`. Any other Google Tag Manager script is refused, because a `GTM-` container runs whatever JavaScript its owner sets up. If you take an analytics id from the IG, only use it if it's a `G-` id.
17. **Load the publisher's script on every page.** `fhir-publisher-scripts.js` goes beside `fhir-table-scripts.js` (`<script type="text/javascript" src="fhir-publisher-scripts.js"> </script>`). The publisher's generated content has no scripts of its own: tables, buttons, validation links, data set pages and the plain language box put their values in `data-` attributes, and this script sets them up. The language redirect pages give their languages in `<body data-langs="...">`, for `assets/js/lang-redirects.js`.
18. **No event handlers, and the content security policy comes first.** No `onclick`, `onload`, `onchange` or any other `on...` attribute, in your pages or in the HTML your scripts build: name what a click, a change or typing does with `data-fhir-action="..."` (and its arguments in other `data-` attributes, such as `data-fhir-target`), and handle it in your `.js` file, or use one of the actions `fhir-publisher-scripts.js` already has. And put `{% if site.data.fhir.csp %}<meta http-equiv="Content-Security-Policy" content="{{site.data.fhir.csp | escape}}"/>{% endif %}` straight after `<head>` in every page you make (your page header, a search form, any page with its own `<head>`), before anything else. The publisher sets `site.data.fhir.csp` on the ci-build and in builds for publication, and then stops the build if a page doesn't start with it; the browser then refuses inline scripts, event handlers and `javascript:` URLs whatever gets past the checks. It allows scripts from the page's own site, Google Analytics and the few allowed hl7.org scripts, and no `eval`. (It isn't set in other builds, because it stops scripts on pages opened from disk.)
19. **No URL runs script.** No `javascript:` or `vbscript:` in any `href`, `src`, `action`, `xlink:href` and so on, however it's written, no `data:` URL as the content of an `iframe`, `object` or `embed`, no `<base>`, and no `srcdoc`. The publisher also checks the files that aren't pages, because a browser runs what's in a file it opens, whatever the link that got it there: an XML file may not have an `xml-stylesheet`, or anything active in the XHTML, SVG or MathML namespaces, and a file whose extension gives it no type may not start with `<` (give it an `.html` or `.txt` extension).
20. **A `.js` file with front matter is run through Jekyll.** It's trusted because its source in your template is, so the values it takes from the IG are data: write each one with `jsonify` (in a `.js` file, unlike in a page, that is enough). Never `markdownify` a value here (rule 14): nothing checks the HTML that kramdown makes. If a script needs the IG's markdown as HTML, use the HTML the publisher renders for it (rule 21).
21. **Don't build HTML from IG data in your scripts.** The publisher checks the pages, but it can't see what your scripts put into a page when it runs. So a script that inserts data from the IG (descriptions, titles, narratives, the translations a child template can replace) must insert it as text (`textContent`, jQuery `.text()`). Don't pass it to `innerHTML`, jQuery `.html()` or `$('<div>').html(...)` - not even into an element that isn't in the page, because an `<img onerror>` in it still runs. To get the text out of some HTML, use `DOMParser`, which runs nothing. Where the IG's content has to be shown as HTML, render it into the page with Liquid (escaped as in rule 14), where the publisher checks it, and have your script show, hide or move it. The one exception is HTML the publisher renders for scripts to insert (`descriptionHtml` in `site.data.resources`, `artifactDescriptionsHtml` in `site.data.fhir.ig`), which has nothing active in it; the artifacts table uses it. The publisher also checks the HTML in the data files that scripts insert into pages: `artifacts-table-data.js`, and the narratives in a dataset's `NAME-data.js`. A script that adds a new data file like these must have the publisher check it too. Never use `markdownify` on anything a script will insert (rule 14: kramdown is not trusted).

## Network

22. **Use `<get>` only with fixed URLs,** or URLs built from fixed parts, and honour `ig.networkprohibited`.

## Changes

23. **Have changes reviewed before release.** Any change to a trusted template's `scripts/`, `config.json` or `.js` files is reviewed against these rules by another person and by AI before it's released. Adding a template to the trusted list is agreed with the FHIR Product Director first.
