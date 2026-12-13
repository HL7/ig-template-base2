---
---
// Per-language text, serialized as data by Jekyll (AUTHOR-RULES.md rule 20).
const datasetStrings = {
{%- assign codes = site.data.languages.langs | map: 'code' -%}
{%- if codes == nil or codes.size == 0 -%}
  {%- assign defLang = site.data.languages.defLang | default: 'en' -%}
  {%- assign codes = defLang | split: ',' -%}
{%- endif -%}
{%- for lang in codes -%}
  {%- assign strings = site.data.stringsBase[lang] | default: site.data.stringsBase.en -%}
  {{ lang | jsonify }}: {
    "DatasetIndexNotLoaded": {{ strings['DatasetIndexNotLoaded'] | default: "Index not loaded" | jsonify }},
    "DatasetFound": {{ strings['DatasetFound'] | default: "(%COUNT% found)" | jsonify }},
    "DatasetNoMatches": {{ strings['DatasetNoMatches'] | default: "No content found matching your criteria" | jsonify }},
    "DatasetShowing": {{ strings['DatasetShowing'] | default: "Showing first %LIMIT% of %COUNT% results" | jsonify }},
    "Show": {{ strings['Show'] | default: "Show" | jsonify }},
    "Hide": {{ strings['Hide'] | default: "Hide" | jsonify }},
    "DatasetNoNarrative": {{ strings['DatasetNoNarrative'] | default: "No narrative available" | jsonify }},
    "DatasetNoId": {{ strings['DatasetNoId'] | default: "No resource ID specified" | jsonify }},
    "DatasetNoData": {{ strings['DatasetNoData'] | default: "Data not found. Make sure the data JS file is in the same folder." | jsonify }},
    "DatasetNotFound": {{ strings['DatasetNotFound'] | default: "Resource \"%ID%\" not found" | jsonify }},
    "DatasetDetails": {{ strings['DatasetDetails'] | default: "%NAME% - %TYPE% Details" | jsonify }},
    "ResourceModel": {{ strings['ResourceModel'] | default: "Resource" | jsonify }},
    "Raw": {{ strings['Raw'] | default: "Raw %FMT%" | jsonify }}
  }{% unless forloop.last %},{% endunless %}
{%- endfor %}
};

function datasetText(key, replacements = {}) {
  const lang = document.documentElement.lang || 'en';
  const strings = datasetStrings[lang] || datasetStrings[lang.split('-')[0]] || datasetStrings.en || {};
  const text = strings[key] || key;
  // Replace only tokens in the original message, never tokens introduced by a value.
  return text.replace(/%([A-Z]+)%/g, (token, name) =>
    Object.prototype.hasOwnProperty.call(replacements, name) ? String(replacements[name]) : token);
}

function datasetMessage(container, className, key, replacements) {
  const message = document.createElement('div');
  message.className = className;
  message.textContent = datasetText(key, replacements);
  container.replaceChildren(message);
}

// ========================================
// Generic Resource Browser
// ========================================

// Configuration passed to init()
let config = null;

// Index data (loaded via script tag)
let indexData = null;
let columns = [];
let dictionaries = {};
let resources = [];

// Column indices (set after loading)
let colIdx = {};

// ========================================
// Utility Functions
// ========================================

// Parse URL parameters based on configured search params
function getUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const result = {};
  
  for (const param of config.searchParams) {
    result[param] = params.get(param) || '';
  }
  
  return result;
}

// Check if any search params are present
function hasSearchParams(params) {
  return config.searchParams.some(param => params[param]);
}

// Escape HTML, for text and for attribute values ("" too, which serializing a text node doesn't escape)
function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
}

// The detail page comes from the IG's dataset configuration: only ever a page in the IG (the publisher
// checks this too), never a url with a scheme such as javascript:
function detailPageUrl(id) {
  const page = String(config.detailPage || '');
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*\.html?$/.test(page) || page.includes('..')) {
    return null;
  }
  return page + '?id=' + encodeURIComponent(id);
}

// Get value from a resource row, resolving dictionary references
function getValue(row, colName) {
  const idx = colIdx[colName];
  if (idx === undefined) return null;
  
  const val = row[idx];
  if (val === null || val === undefined || val === -1) return null;
  
  // Check if this column uses a dictionary
  const dict = dictionaries[colName];
  if (dict) {
    if (Array.isArray(val)) {
      return val.map(i => i >= 0 ? dict[i] : null).filter(v => v !== null);
    }
    return val >= 0 ? dict[val] : null;
  }
  
  return val;
}

// Get single string value (first if array)
function getStringValue(row, colName) {
  const val = getValue(row, colName);
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

// Check if a value matches the search term (case-insensitive, starts-with)
function matchesSearch(value, searchTerm) {
  if (!searchTerm) return true;
  if (!value) return false;
  
  const lowerSearch = searchTerm.toLowerCase();
  
  if (Array.isArray(value)) {
    return value.some(v => v && v.toLowerCase().includes(lowerSearch));
  }
  
  return value.toLowerCase().includes(lowerSearch);
}

// ========================================
// Search Functions
// ========================================

// Perform the search using the in-memory index
function performSearch(params) {
  const startTime = performance.now();
  const resultsBody = document.getElementById('resultsBody');
  const totalCount = document.getElementById('totalCount');
  const searchTime = document.getElementById('searchTime');

  if (!indexData) {
    datasetMessage(resultsBody, 'error', 'DatasetIndexNotLoaded');
    return;
  }

  // Filter resources based on all configured search params
  const matches = resources.filter(row => {
    for (const param of config.searchParams) {
      if (params[param] && !matchesSearch(getValue(row, param), params[param])) {
        return false;
      }
    }
    return true;
  });

  const elapsed = (performance.now() - startTime).toFixed(1);
  
  totalCount.textContent = datasetText('DatasetFound', {COUNT: matches.length});
  searchTime.textContent = `${elapsed}ms`;

  if (matches.length === 0) {
    datasetMessage(resultsBody, 'empty-state', 'DatasetNoMatches');
    return;
  }

  // Render results table
  const displayResults = matches.slice(0, config.maxResults);
  
  // Build table header from configured columns
  let html = `
    <table class="grid">
      <thead>
        <tr>
          ${config.displayColumns.map(col => `<th>${escapeHtml(col.label)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
  `;
  
  // Build table rows
  for (const row of displayResults) {
    html += '<tr>';
    
    for (const col of config.displayColumns) {
      const value = getStringValue(row, col.key);
      
      if (col.isLink && value) {
        const url = detailPageUrl(getStringValue(row, 'id'));
        html += url ? `<td><a href="${escapeHtml(url)}">${escapeHtml(value)}</a></td>` : `<td>${escapeHtml(value)}</td>`;
      } else {
        html += `<td>${escapeHtml(value)}</td>`;
      }
    }
    
    html += '</tr>';
  }
  
  html += '</tbody></table>';
  
  resultsBody.innerHTML = html;
  if (matches.length > config.maxResults) {
    const message = document.createElement('div');
    message.className = 'empty-state';
    message.textContent = datasetText('DatasetShowing', {LIMIT: config.maxResults, COUNT: matches.length});
    resultsBody.appendChild(message);
  }
}

// ========================================
// Index Loading
// ========================================

// Initialize the index from the global variable
function loadIndex() {  
  try {
    if (typeof INDEX === 'undefined') {
      throw new Error('Index not found. Make sure the index JS file is in the same folder.');
    }
    
    indexData = INDEX;
    columns = indexData.columns || [];
    dictionaries = indexData.dictionaries || {};
    resources = indexData.resources || [];
    
    // Build column index map
    columns.forEach((col, idx) => {
      colIdx[col] = idx;
    });
    
    return true;
    
  } catch (error) {
    console.error('Error loading index:', error);
    return false;
  }
}

// ========================================
// Search Page Initialization
// ========================================

function init(cfg) {
  config = cfg;
  const params = getUrlParams();
  
  // Populate form fields from URL params
  for (const param of config.searchParams) {
    const element = document.getElementById(param);
    if (element) {
      element.value = params[param];
    }
  }

  // Load index from global variable
  const loaded = loadIndex();
  
  // If we have search params and index loaded, perform the search
  if (loaded && hasSearchParams(params)) {
    performSearch(params);
  }
}

// ========================================
// Detail Page Functions
// ========================================

// Get id from URL
function getIdParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id') || '';
}

// Toggle JSON section visibility
function toggleJson() {
  const content = document.getElementById('jsonContent');
  const toggle = document.getElementById('jsonToggle');
  
  if (content.classList.contains('open')) {
    content.classList.remove('open');
    toggle.textContent = datasetText('Show');
  } else {
    content.classList.add('open');
    toggle.textContent = datasetText('Hide');
  }
}

// Render resource details
function renderResource(res) {
  // the publisher generated this narrative, and checks the html in the data file (NAME-data.js) the same way as
  // the html in a page, because nothing else sees what this script puts into the page
  const narrativeHtml = res.text?.div || '';
  
  return `
    <div class="narrative">
      ${narrativeHtml}
    </div>
    
    <div class="json-section">
      <div class="json-header" data-fhir-action="toggle-json">
        <span class="json-title"></span>
        <span class="json-toggle" id="jsonToggle"></span>
      </div>
      <div class="json-content" id="jsonContent">
        <pre class="raw-json">${escapeHtml(JSON.stringify(res, null, 2))}</pre>
      </div>
    </div>
  `;
}

// Load and display the resource
function loadResource() {
  const content = document.getElementById('content');
  const id = getIdParam();

  if (!id) {
    datasetMessage(content, 'empty-state', 'DatasetNoId');
    return;
  }

  if (typeof DATA_SET === 'undefined') {
    datasetMessage(content, 'error', 'DatasetNoData');
    return;
  }

  const res = DATA_SET[id];

  if (!res) {
    datasetMessage(content, 'empty-state', 'DatasetNotFound', {ID: id});
    return;
  }

  content.innerHTML = renderResource(res);
  if (!res.text?.div) content.querySelector('.narrative').textContent = datasetText('DatasetNoNarrative');
  content.querySelector('.json-title').textContent = datasetText('Raw', {FMT: 'JSON'});
  content.querySelector('#jsonToggle').textContent = datasetText('Show');

  // Update page title
  const name = res.code?.coding?.[0]?.display || res.name || id;
  document.title = datasetText('DatasetDetails', {NAME: name, TYPE: res.resourceType || datasetText('ResourceModel')});
}
