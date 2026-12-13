---
---
{%- comment -%}
  Rendered by Jekyll (the front matter above makes Jekyll run Liquid over this file).
  Emits the artifacts table data for every language of the IG, keyed by language code:
    window.artifactsTableData = { "<lang>": { labels, groupDescriptions, rows }, ... }
  Row fields: p=grouping position, gid=grouping id, g=grouping label, n=title, i=id, t=type,
  u=page url, r=reference, d=description (HTML).
  Consumed by assets/js/artifacts-table.js, which picks the block matching the page's html lang attribute.
{%- endcomment -%}
{%- assign codes = site.data.languages.langs | map: 'code' -%}
{%- if codes == nil or codes.size == 0 -%}
  {%- assign defLang = site.data.languages.defLang | default: 'en' -%}
  {%- assign codes = defLang | split: ',' -%}
{%- endif -%}
window.artifactsTableData = {
{%- for lang in codes %}
{%- assign strings = site.data.stringsBase[lang] | default: site.data.stringsBase.en -%}
{%- assign groupingStrings = site.data.stringsArtifacts[lang] | default: site.data.stringsArtifacts.en %}
  {{ lang | jsonify }}: {
    "labels": {
      "type":        {{ strings['Type']        | default: 'Type'         | jsonify }},
      "category":    {{ strings['Category']    | default: 'Category'     | jsonify }},
      "useGrouping": {{ strings['UseGrouping'] | default: 'Use grouping' | jsonify }},
      "clearAll":      {{ strings['ClearAll']           | default: 'Clear all'             | jsonify }},
      "linkToSection": {{ strings['LinkToThisSection'] | default: 'Link to this section' | jsonify }},
      "headings":      {{ strings['Headings']          | default: 'Headings'             | jsonify }},
      "headingsFull":  {{ strings['HeadingsFull']      | default: 'Full'                 | jsonify }},
      "headingsTitle": {{ strings['HeadingsTitle']     | default: 'Title'                | jsonify }},
      "headingsNone":  {{ strings['HeadingsNone']      | default: 'None'                 | jsonify }},
      "removeFilter": {{ strings['RemoveFilter'] | default: 'Remove filter' | jsonify }}
    },
    "tableLanguage": {
      "emptyTable": {{ strings['TableEmpty'] | default: 'No data available in table' | escape | jsonify }},
      "info": {{ strings['TableInfo'] | default: 'Showing _START_ to _END_ of _TOTAL_ entries' | escape | jsonify }},
      "infoEmpty": {{ strings['TableInfoEmpty'] | default: 'Showing 0 to 0 of 0 entries' | escape | jsonify }},
      "infoFiltered": {{ strings['TableInfoFiltered'] | default: '(filtered from _MAX_ total entries)' | escape | jsonify }},
      "lengthMenu": {{ strings['TableLengthMenu'] | default: '_MENU_ entries per page' | escape | jsonify }},
      "zeroRecords": {{ strings['TableZeroRecords'] | default: 'No matching records found' | escape | jsonify }},
      "paginate": {
        "first": {{ strings['TableFirst'] | default: 'First' | escape | jsonify }},
        "last": {{ strings['TableLast'] | default: 'Last' | escape | jsonify }},
        "next": {{ strings['TableNext'] | default: 'Next' | escape | jsonify }},
        "previous": {{ strings['TablePrevious'] | default: 'Previous' | escape | jsonify }}
      },
      "aria": {
        "orderable": {{ strings['TableSort'] | default: 'Activate to sort' | escape | jsonify }},
        "orderableReverse": {{ strings['TableSortReverse'] | default: 'Activate to invert sorting' | escape | jsonify }},
        "orderableRemove": {{ strings['TableSortRemove'] | default: 'Activate to remove sorting' | escape | jsonify }},
        "paginate": {
          "first": {{ strings['TableFirst'] | default: 'First' | escape | jsonify }},
          "last": {{ strings['TableLast'] | default: 'Last' | escape | jsonify }},
          "next": {{ strings['TableNext'] | default: 'Next' | escape | jsonify }},
          "previous": {{ strings['TablePrevious'] | default: 'Previous' | escape | jsonify }}
        }
      }
    },
    "groupDescriptions": {
{%- assign seenGids = "|" -%}
{%- assign firstDesc = true -%}
{%- for r in site.data.artifactsTable -%}
{%- assign marker = r.groupingId | prepend: "|" | append: "|" -%}
{%- unless seenGids contains marker -%}
{%- assign seenGids = seenGids | append: r.groupingId | append: "|" -%}
{%- assign descKey = r.groupingName | append: 'Desc' -%}
{%- comment -%}
  The template's own grouping descriptions are plain text; the IG's are markdown, which the publisher has
  already rendered as html with nothing active in it (never markdownify here: artifacts-table.js puts this
  html into the page, where HTMLInspector doesn't see it, and kramdown makes active html from plain markdown)
{%- endcomment -%}
{%- assign descHtml = groupingStrings[descKey] | escape -%}
{%- if descHtml == nil or descHtml == '' -%}
  {%- assign gHtml = site.data.fhir.ig.artifactDescriptionsHtml.groupings[r.groupingId] -%}
  {%- assign descHtml = gHtml[lang] | default: gHtml.src -%}
{%- endif -%}
{%- if descHtml and descHtml != '' %}
      {% unless firstDesc %},{% endunless %}{{ r.groupingId | jsonify }}: {{ descHtml | jsonify }}
{%- assign firstDesc = false -%}
{%- endif -%}
{%- endunless -%}
{%- endfor %}
    },
    "rows": [
{%- for r in site.data.artifactsTable -%}
{%- assign titleSrc = r.title | default: r.name -%}
{%- assign ttl = titleSrc[lang] | default: titleSrc.src -%}
{%- assign rid = r.id | default: '' -%}
{%- if rid == '' -%}{%- assign rid = r.ref | split: "/" | last -%}{%- endif -%}
{%- comment -%}
  Prefer the resource's own description -- the same field the resource pages render -- so the table
  cannot drift from them; fall back to the description in the IG's own definition.
  descriptionlang is indexed with the Liquid variable lang, unlike the layouts, which index it with
  the publisher's per-language placeholder: those are rendered once per language, whereas this file
  emits every language in a single pass.
{%- endcomment -%}
{%- assign resource = site.data.resources[r.ref] -%}
{%- comment -%}
  html the publisher rendered from the markdown, with nothing active in it (see groupDescriptions above:
  never markdownify here)
{%- endcomment -%}
{%- assign igHtml = site.data.fhir.ig.artifactDescriptionsHtml.resources[r.ref] -%}
{%- assign desc = resource.descriptionHtmllang[lang] | default: resource.descriptionHtml | default: igHtml[lang] | default: igHtml.src | default: '' | strip -%}
{%- assign gKey = r.groupingName | append: 'Name' -%}
{%- assign groupLabel = groupingStrings[gKey] | default: r.groupingName %}
      { "p":{{ r.groupingPos | jsonify }}, "gid":{{ r.groupingId | jsonify }}, "g":{{ groupLabel | jsonify }}, "n":{{ ttl | jsonify }}, "i":{{ rid | jsonify }}, "t":{{ r.type | jsonify }}, "u":{{ r.url | jsonify }}, "r":{{ r.ref | jsonify }}, "d":{{ desc | jsonify }} }{%- unless forloop.last -%},{%- endunless %}
{%- endfor %}
    ]
  }{% unless forloop.last %},{% endunless %}
{%- endfor %}
};
