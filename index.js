// =========================================================
// ARPA Studio - Application State & Predefined Functions
// =========================================================

const SAMPLE_MOVIESMOD_SCRIPT = {
  "1000": {
    name: "Start",
    conditionalRoutes: { next: 1001 },
    metadata:
      'console.log("Starting Node 1000");\nactions.openNewTab("https://moviesmod.zone/download-office-romance-2026-hindi-english-480p-720p-1080p/");\nglobalVars.set("next", "next");\nconsole.log("End of Node 1000");',
  },
  "1001": {
    name: "Extract Link",
    conditionalRoutes: { open_link: 1002 },
    metadata:
      'console.log("Running Node 1001");\nlet open_link_e;\nlet XpathsCollection = document.querySelectorAll(".maxbutton-download-links");\nconsole.log(XpathsCollection);\nif (XpathsCollection && XpathsCollection.length > 0) {\n  open_link_e = Array.from(XpathsCollection).find((element) => {\n    let text = element.parentNode.previousElementSibling.innerText;\n    return text !== undefined && text.includes("720p");\n  });\n}\nlet open_link_e_xpath = actions.getXpathFromElement(open_link_e);\nconsole.log("open_link_e:", open_link_e_xpath);\nglobalVars.set("open_link_x", open_link_e_xpath);\nglobalVars.set("next", "open_link");\nconsole.log("End of Node 1001");',
  },
  "1002": {
    name: "Click Download Link",
    conditionalRoutes: { Next: 1003 },
    metadata:
      'console.log("Running Node 1002");\nasync function clickElement() {\n  let counter = 5;\n  let open_link_e_xpath = await globalVars.get("open_link_x");\n  let open_link_e = actions.getElementByXpath(open_link_e_xpath);\n  while (counter > 0) {\n    if (open_link_e) {\n      actions.openNewTab(open_link_e.href);\n      console.log("Element found and link opened in new tab");\n      break;\n    } else {\n      await actions.sleep(1000);\n      console.log("Element not found, retrying...");\n      counter--;\n    }\n  }\n}\nawait clickElement();\nawait actions.sleep(5000);\nglobalVars.set("next", "Next");\nconsole.log("End of Node 1002");',
  },
  "1003": {
    name: "End",
    conditionalRoutes: {},
    metadata:
      'console.log("Running Node 1003");\nconsole.log("Bot ended");\nconsole.log("End of Node 1003");',
  },
};

const state = {
  nodes: [
    {
      id: 1000,
      name: "Start",
      metadata:
        'console.log("Starting Node 1000");\nconsole.log("Root node");\nglobalVars.set("next", "next");\nconsole.log("End of Node 1000");',
      branches: [{ conditionValue: "next", next: 1001 }],
      x: 0,
      y: 0,
    },
    { 
      id: 1001,
      name: "Success Logger",
      metadata:
        'console.log("Running Node 1001");\n// Code here\n\nconsole.log("End of Node 1001");',
      branches: [],
      x: 0,
      y: 0,
    },
  ],
  nextIdCounter: 1002,
};

const default_state = JSON.parse(JSON.stringify(state));
const initial_state = JSON.parse(JSON.stringify(state));

let activeNodeId = null;
let selectedNodeId = 1000;
let activeEditorInstance = null;
let zoomLevel = 1;
let panX = 0;
let panY = 0;
let nodeCompileErrors = {};
let sandboxVars = {};
let isInspectorOpen = true;
let suppressNextCardClick = false;

let connectMode = {
  active: false,
  sourceId: null,
  mouseX: null,
  mouseY: null,
};

// Predefined Web / API Automation Functions
const inbuiltFunctions = [
  {
    label: "actions.openNewTab",
    category: "Browser",
    insertText: "actions.openNewTab('${1:https://example.com}');",
    plainText: "actions.openNewTab('https://example.com');",
    detail: "Opens URL in a new browser tab",
  },
  {
    label: "globalVars.set",
    category: "Variables",
    insertText: "globalVars.set('${1:next}', '${2:next}');",
    plainText: "globalVars.set('next', 'next');",
    detail: "Sets shared variable or next route key",
  },
  {
    label: "globalVars.get",
    category: "Variables",
    insertText: "await globalVars.get('${1:key}');",
    plainText: "await globalVars.get('key');",
    detail: "Reads shared workflow variable",
  },
  {
    label: "window.globalVars.set",
    category: "Variables",
    insertText: "window.globalVars.set('${1:key}', '${2:value}');",
    plainText: "window.globalVars.set('key', 'value');",
    detail: "Window-scoped variable setter",
  },
  {
    label: "window.globalVars.get",
    category: "Variables",
    insertText: "await window.globalVars.get('${1:key}');",
    plainText: "await window.globalVars.get('key');",
    detail: "Window-scoped variable getter",
  },
  {
    label: "actions.sleep",
    category: "Timing",
    insertText: "await actions.sleep(${1:1000});",
    plainText: "await actions.sleep(1000);",
    detail: "Pauses execution for given milliseconds",
  },
  {
    label: "actions.clickwait_onload",
    category: "DOM",
    insertText: "actions.clickwait_onload('${1://button[@id=\"submit\"]}');",
    plainText: "actions.clickwait_onload('//button[@id=\"submit\"]');",
    detail: "Clicks XPath element and waits for page load",
  },
  {
    label: "actions.write_value_to_xpath",
    category: "DOM",
    insertText: "actions.write_value_to_xpath('${1://input}', '${2:value}');",
    plainText: "actions.write_value_to_xpath('//input', 'value');",
    detail: "Sets input element value via XPath",
  },
  {
    label: "actions.write_to_xpath",
    category: "DOM",
    insertText: "actions.write_to_xpath('${1://input}', '${2:value}');",
    plainText: "actions.write_to_xpath('//input', 'value');",
    detail: "Types text into element via XPath",
  },
  {
    label: "actions.getXpathFromElement",
    category: "DOM",
    insertText: "actions.getXpathFromElement(${1:element});",
    plainText: "actions.getXpathFromElement(element);",
    detail: "Computes XPath string from a DOM element",
  },
  {
    label: "actions.getElementByXpath",
    category: "DOM",
    insertText: "actions.getElementByXpath(${1:xpath});",
    plainText: "actions.getElementByXpath(xpath);",
    detail: "Resolves DOM element by XPath",
  },
  {
    label: "actions.fetchApi",
    category: "API",
    insertText:
      "const res = await fetch('${1:https://api.example.com/data}', {\n  method: '${2:GET}',\n  headers: { 'Content-Type': 'application/json' }\n});\nconst data = await res.json();",
    plainText:
      "const res = await fetch('https://api.example.com/data');\nconst data = await res.json();",
    detail: "Fetch REST/JSON API endpoint inside node",
  },
  {
    label: "console.log",
    category: "Debug",
    insertText: "console.log(${1:'msg'});",
    plainText: "console.log('msg');",
    detail: "Logs message to ARPA execution console",
  },
];

const cloudConfig = {
  baseUrl:
    localStorage.getItem("arpa_cloud_url") ||
    "https://storage.googleapis.com/bot-trees",
  fileName: localStorage.getItem("arpa_cloud_filename") || "rpa_script.json",
  authToken: localStorage.getItem("arpa_cloud_token") || "",
};

const GITHUB_BASE_URL =
  "https://raw.githubusercontent.com/punithashunmugam4/bot-automation-trees/main";
let bot_list = [];

// DOM References
const inspectorPanel = document.getElementById("inspector-panel");
const toggleInspectorBtn = document.getElementById("toggle-inspector-btn");
const closeInspectorBtn = document.getElementById("close-inspector-btn");
const reopenInspectorBtn = document.getElementById("reopen-inspector-btn");
const workspace = document.getElementById("canvas-workspace");
const canvasStage = document.getElementById("canvas-stage");
const treeContainer = document.getElementById("tree-container");
const canvas = document.getElementById("arrow-canvas");
const ctx = canvas.getContext("2d");
const jsonPreview = document.getElementById("json-preview");
const editDrawer = document.getElementById("edit-drawer");
const drawerResizer = document.getElementById("drawer-resizer");
const drawerBody = document.getElementById("drawer-body");
const drawerTitle = document.getElementById("drawer-title");
const closeDrawerBtn = document.getElementById("close-drawer-btn");
const consoleOutputEl = document.getElementById("console-output");
const globalVarsViewEl = document.getElementById("global-vars-view");

const NODE_WIDTH = 204;
const VERTICAL_SPACING = 152;
const COMPACT_HORIZONTAL_GAP = 246;

// =========================================================
// Left Panel Open / Close Controls
// =========================================================

function setInspectorOpen(open) {
  isInspectorOpen = Boolean(open);
  inspectorPanel.classList.toggle("collapsed", !isInspectorOpen);
  toggleInspectorBtn.classList.toggle("active-mode", isInspectorOpen);
  reopenInspectorBtn.classList.toggle("hidden", isInspectorOpen);

  setTimeout(() => {
    calculateAutoTreeLayout();
    render();
  }, 240);
}

toggleInspectorBtn.addEventListener("click", () => {
  setInspectorOpen(!isInspectorOpen);
});
closeInspectorBtn.addEventListener("click", () => {
  setInspectorOpen(false);
});
reopenInspectorBtn.addEventListener("click", () => {
  setInspectorOpen(true);
});

// =========================================================
// Utilities & Toasts
// =========================================================

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3400);
}

function insertCodeAtCursor(text) {
  if (!activeEditorInstance || !text) return;
  const position = activeEditorInstance.getPosition();
  activeEditorInstance.executeEdits("fn-picker", [
    {
      range: new monaco.Range(
        position.lineNumber,
        position.column,
        position.lineNumber,
        position.column,
      ),
      text,
      forceMoveMarkers: true,
    },
  ]);
  activeEditorInstance.focus();
}

// =========================================================
// Right Drawer Resizing
// =========================================================

let isDrawerResizing = false;
function setDrawerWidth(width) {
  const clamped = Math.min(Math.max(width, 340), 900);
  editDrawer.style.setProperty("--drawer-width", `${clamped}px`);
}

if (drawerResizer) {
  drawerResizer.addEventListener("pointerdown", (e) => {
    if (!editDrawer.classList.contains("open")) return;
    isDrawerResizing = true;
    e.preventDefault();
  });
}

window.addEventListener("pointermove", (e) => {
  if (!isDrawerResizing) return;
  setDrawerWidth(window.innerWidth - e.clientX);
});

window.addEventListener("pointerup", () => {
  isDrawerResizing = false;
});

// =========================================================
// 2D Canvas Pan & Mouse Wheel Zoom
// =========================================================

function applyStageTransform(animate = false) {
  canvasStage.classList.toggle("animate-pan", animate);
  canvasStage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomLevel})`;

  const gridSize = 22 * zoomLevel;
  workspace.style.backgroundSize = `${gridSize}px ${gridSize}px`;
  workspace.style.backgroundPosition = `${panX}px ${panY}px`;

  document.getElementById("zoom-level-label").textContent = `${Math.round(
    zoomLevel * 100,
  )}%`;
}

function applyZoom(nextZoom, pivotX = null, pivotY = null, animate = true) {
  const clamped = Math.min(Math.max(nextZoom, 0.35), 2.0);
  const cx = pivotX !== null ? pivotX : workspace.clientWidth / 2;
  const cy = pivotY !== null ? pivotY : workspace.clientHeight / 2;

  const worldX = (cx - panX) / zoomLevel;
  const worldY = (cy - panY) / zoomLevel;

  zoomLevel = clamped;
  panX = cx - worldX * zoomLevel;
  panY = cy - worldY * zoomLevel;
  applyStageTransform(animate);
}

function setupCanvasPanning() {
  let isPanning = false;
  let startX = 0;
  let startY = 0;
  let startPanX = 0;
  let startPanY = 0;

  workspace.addEventListener("pointerdown", (e) => {
    if (connectMode.active) return;
    if (e.target.closest(".node-card")) return;
    if (e.button !== 0 && e.button !== 1) return;

    isPanning = true;
    startX = e.clientX;
    startY = e.clientY;
    startPanX = panX;
    startPanY = panY;
    workspace.classList.add("panning");
    e.preventDefault();
  });

  window.addEventListener("pointermove", (e) => {
    if (!isPanning) return;
    panX = startPanX + (e.clientX - startX);
    panY = startPanY + (e.clientY - startY);
    applyStageTransform(false);
  });

  window.addEventListener("pointerup", () => {
    if (!isPanning) return;
    isPanning = false;
    workspace.classList.remove("panning");
  });

  // Mouse scroll wheel zooms in/out around cursor; Shift+Wheel pans horizontally
  workspace.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 24;

      if (e.shiftKey) {
        panX -= dy || e.deltaX;
        applyStageTransform(false);
        return;
      }

      if (dy !== 0) {
        const rect = workspace.getBoundingClientRect();
        const factor = Math.exp(-dy * 0.0012);
        applyZoom(
          zoomLevel * factor,
          e.clientX - rect.left,
          e.clientY - rect.top,
          false,
        );
      }
    },
    { passive: false },
  );
}

function attachNodeDragHandlers(card, node) {
  let isDragging = false;
  let hasMoved = false;
  let startX = 0;
  let startY = 0;
  let origX = 0;
  let origY = 0;

  card.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || connectMode.active) return;
    e.stopPropagation();
    isDragging = true;
    hasMoved = false;
    startX = e.clientX;
    startY = e.clientY;
    origX = node.x;
    origY = node.y;
  });

  const onMove = (e) => {
    if (!isDragging) return;
    const rawDx = e.clientX - startX;
    const rawDy = e.clientY - startY;

    if (!hasMoved && Math.hypot(rawDx, rawDy) > 5) {
      hasMoved = true;
      card.classList.add("dragging");
    }

    if (hasMoved) {
      node.x = Math.round(origX + rawDx / zoomLevel);
      node.y = Math.round(origY + rawDy / zoomLevel);
      card.style.left = `${node.x}px`;
      card.style.top = `${node.y}px`;
      drawArrows();
    }
  };

  const onUp = () => {
    if (!isDragging) return;
    isDragging = false;
    if (hasMoved) {
      card.classList.remove("dragging");
      suppressNextCardClick = true;
      setTimeout(() => {
        suppressNextCardClick = false;
      }, 0);
    }
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

// =========================================================
// Search Node ID -> Focus Node & Open Drawer
// =========================================================

function focusNodeById(nodeId) {
  const node = state.nodes.find((n) => n.id === Number(nodeId));
  if (!node) {
    showToast(`Node #${nodeId} not found.`, "error");
    return;
  }

  openDrawer(node.id);

  requestAnimationFrame(() => {
    const card = document.querySelector(`[data-card-id="${node.id}"]`);
    if (!card) return;

    const cardWidth = card.offsetWidth || NODE_WIDTH;
    const cardHeight = card.offsetHeight || 58;
    const nodeCenterX = node.x + cardWidth / 2;
    const nodeCenterY = node.y + cardHeight / 2;

    const wsRect = workspace.getBoundingClientRect();
    const drawerWidth =
      parseFloat(
        getComputedStyle(editDrawer).getPropertyValue("--drawer-width"),
      ) || 540;
    const drawerLeftWhenOpen = window.innerWidth - drawerWidth;
    const overlap = Math.max(0, wsRect.right - drawerLeftWhenOpen);
    const visibleWidth = Math.max(220, workspace.clientWidth - overlap);

    panX = visibleWidth / 2 - nodeCenterX * zoomLevel;
    panY = workspace.clientHeight / 2 - nodeCenterY * zoomLevel;
    applyStageTransform(true);

    card.classList.remove("focus-pulse");
    void card.offsetWidth;
    card.classList.add("focus-pulse");
  });
}

function setupNodeSearch() {
  const box = document.getElementById("node-search-box");
  const input = document.getElementById("node-search-input");
  const resultsEl = document.getElementById("node-search-results");
  if (!box || !input || !resultsEl) return;

  let highlightedIndex = 0;
  let matches = [];

  function renderResults(queryText = "") {
    const q = queryText.trim().toLowerCase().replace(/^#/, "");
    matches = state.nodes.filter(
      (n) =>
        String(n.id).includes(q) ||
        (n.name || "").toLowerCase().includes(q),
    );
    highlightedIndex = 0;

    if (matches.length === 0) {
      resultsEl.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--text-muted)">No node matches "${escapeHtml(
        queryText,
      )}"</div>`;
      resultsEl.classList.remove("hidden");
      return;
    }

    resultsEl.innerHTML = matches
      .map(
        (n, idx) => `
        <button type="button" class="node-search-item ${
          idx === 0 ? "active" : ""
        }" data-node-id="${n.id}">
          <span class="node-search-id">#${n.id}</span>
          <span class="node-search-name">${escapeHtml(
            n.name || "Node " + n.id,
          )}</span>
        </button>
      `,
      )
      .join("");

    resultsEl.querySelectorAll(".node-search-item").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectMatch(Number(btn.getAttribute("data-node-id")));
      });
    });

    resultsEl.classList.remove("hidden");
  }

  function selectMatch(id) {
    resultsEl.classList.add("hidden");
    input.value = "";
    input.blur();
    focusNodeById(id);
  }

  function updateHighlight() {
    resultsEl.querySelectorAll(".node-search-item").forEach((el, i) => {
      el.classList.toggle("active", i === highlightedIndex);
      if (i === highlightedIndex) el.scrollIntoView({ block: "nearest" });
    });
  }

  input.addEventListener("focus", () => renderResults(input.value));
  input.addEventListener("input", () => renderResults(input.value));

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (resultsEl.classList.contains("hidden")) {
        renderResults(input.value);
      } else {
        highlightedIndex = Math.min(highlightedIndex + 1, matches.length - 1);
        updateHighlight();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      highlightedIndex = Math.max(highlightedIndex - 1, 0);
      updateHighlight();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const exactIdMatch = state.nodes.find(
        (n) => String(n.id) === input.value.trim().replace(/^#/, ""),
      );
      const target = exactIdMatch || matches[highlightedIndex];
      if (target) {
        selectMatch(target.id);
      } else {
        showToast("No matching Node ID found.", "error");
      }
    } else if (e.key === "Escape") {
      resultsEl.classList.add("hidden");
      input.blur();
    }
  });

  document.addEventListener("click", (e) => {
    if (!box.contains(e.target)) {
      resultsEl.classList.add("hidden");
    }
  });
}

// =========================================================
// Monaco Initialization + IntelliSense
// =========================================================

require.config({
  paths: {
    vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs",
  },
});

function init() {
  require(["vs/editor/editor.main"], function () {
    if (monaco.languages.typescript?.javascriptDefaults) {
      monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
        target: monaco.languages.typescript.ScriptTarget.ES2022,
        allowNonTsExtensions: true,
        allowJs: true,
      });

      monaco.languages.typescript.javascriptDefaults.addExtraLib(
        `
        declare const actions: {
          openNewTab(url: string): void;
          sleep(ms: number): Promise<void>;
          clickwait_onload(xpath: string): Promise<void>;
          write_value_to_xpath(xpath: string, value: string): void;
          write_to_xpath(xpath: string, value: string): void;
          getXpathFromElement(element: Element | null | undefined): string;
          getElementByXpath(xpath: string): Element | null;
        };
        declare const globalVars: {
          set(key: string, value: any): void;
          get(key: string): Promise<any>;
        };
        interface Window {
          globalVars: typeof globalVars;
        }
        `,
        "ts:arpa-globals.d.ts",
      );
    }

    monaco.languages.registerCompletionItemProvider("javascript", {
      provideCompletionItems: function (model, position) {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: position.column,
        };
        return {
          suggestions: inbuiltFunctions.map((fn) => ({
            label: fn.label,
            kind: monaco.languages.CompletionItemKind.Function,
            insertText: fn.insertText,
            insertTextRules:
              monaco.languages.CompletionItemInsertRule.InsertAsSnippet,
            detail: fn.detail,
            range,
          })),
        };
      },
    });

    closeDrawerBtn.addEventListener("click", closeDrawer);
    window.addEventListener("resize", () => {
      drawArrows();
    });

    setupCanvasPanning();
    setupNodeSearch();
    compileAllNodes(false);
    calculateAutoTreeLayout();
    applyStageTransform(false);
    render();
  });
}

// =========================================================
// Auto-Tree Layout & Graph Mutations
// =========================================================

function calculateAutoTreeLayout() {
  if (state.nodes.length === 0) return;
  const workspaceWidth = workspace.clientWidth || 800;

  const parentOf = {};
  state.nodes.forEach((node) => {
    node.branches.forEach((branch) => {
      if (branch.next !== null) {
        if (!parentOf[branch.next]) parentOf[branch.next] = [];
        parentOf[branch.next].push(node.id);
      }
    });
  });

  const levels = {};
  const visiting = new Set();
  function assignLevel(nodeId, currentLevel) {
    if (visiting.has(nodeId)) return;
    visiting.add(nodeId);
    levels[nodeId] = Math.max(levels[nodeId] || 0, currentLevel);
    const node = state.nodes.find((n) => n.id === nodeId);
    if (node) {
      node.branches.forEach((branch) => {
        if (branch.next !== null && branch.next !== nodeId) {
          assignLevel(branch.next, currentLevel + 1);
        }
      });
    }
    visiting.delete(nodeId);
  }

  const roots = state.nodes.filter((n) => !parentOf[n.id]);
  if (roots.length === 0 && state.nodes.length > 0) roots.push(state.nodes[0]);
  roots.forEach((root) => assignLevel(root.id, 0));

  state.nodes.forEach((n) => {
    if (levels[n.id] === undefined) levels[n.id] = 0;
  });

  const levelGroups = {};
  state.nodes.forEach((node) => {
    const lvl = levels[node.id];
    if (!levelGroups[lvl]) levelGroups[lvl] = [];
    levelGroups[lvl].push(node);
  });

  const sortedLevels = Object.keys(levelGroups)
    .map((s) => parseInt(s, 10))
    .sort((a, b) => a - b);

  sortedLevels.forEach((lvl) => {
    const rowNodes = levelGroups[lvl];

    if (lvl > 0) {
      rowNodes.sort((a, b) => {
        const pIdsA = parentOf[a.id] || [];
        const pIdsB = parentOf[b.id] || [];
        const pNodeA = state.nodes.find((n) => n.id === pIdsA[0]);
        const pNodeB = state.nodes.find((n) => n.id === pIdsB[0]);

        const xA = pNodeA ? pNodeA.x : 0;
        const xB = pNodeB ? pNodeB.x : 0;
        if (xA !== xB) return xA - xB;

        if (pNodeA && pNodeB && pNodeA.id === pNodeB.id) {
          const idxA = pNodeA.branches.findIndex((br) => br.next === a.id);
          const idxB = pNodeB.branches.findIndex((br) => br.next === b.id);
          return idxA - idxB;
        }
        return a.id - b.id;
      });
    }

    const count = rowNodes.length;
    const rowY = 74 + lvl * VERTICAL_SPACING;
    const totalRowWidth = (count - 1) * COMPACT_HORIZONTAL_GAP;
    const startX = workspaceWidth / 2 - totalRowWidth / 2 - NODE_WIDTH / 2;

    rowNodes.forEach((node, index) => {
      node.y = rowY;
      node.x = Math.round(startX + index * COMPACT_HORIZONTAL_GAP);
    });
  });
}

function selectNode(nodeId) {
  selectedNodeId = nodeId;
  document
    .querySelectorAll(".node-card")
    .forEach((c) => c.classList.remove("selected"));
  const card = document.querySelector(`[data-card-id="${nodeId}"]`);
  if (card) card.classList.add("selected");
}

function createNewNode(customId = null) {
  const newId = customId || state.nextIdCounter++;
  const newNode = {
    id: newId,
    name: `Node Task ${newId}`,
    metadata: `console.log("Running Node ${newId}");\n// Code here\nglobalVars.set("next", "next");\nconsole.log("End of Node ${newId}");`,
    branches: [],
    x: 0,
    y: 0,
  };
  state.nodes.push(newNode);
  selectedNodeId = newId;
  compileNode(newNode);
  calculateAutoTreeLayout();
  render();
  return newNode;
}

function addChildNode(parentId) {
  const parentNode = state.nodes.find((n) => n.id === parentId);
  if (!parentNode) return;

  const childId = state.nextIdCounter++;
  const childNode = createNewNode(childId);
  parentNode.branches.push({ conditionValue: "Next", next: childId });

  calculateAutoTreeLayout();
  render();
  openDrawer(parentId);
  return childNode;
}

function connectNodes(sourceId, targetId) {
  if (sourceId === targetId) {
    showToast("Cannot connect a node to itself.", "error");
    return;
  }
  const sourceNode = state.nodes.find((n) => n.id === sourceId);
  const targetNode = state.nodes.find((n) => n.id === targetId);
  if (!sourceNode || !targetNode) return;

  const alreadyLinked = sourceNode.branches.some((b) => b.next === targetId);
  if (alreadyLinked) {
    showToast(
      `Node #${sourceId} is already connected to #${targetId}.`,
      "error",
    );
    return;
  }

  const label = prompt(
    `Condition route name (#${sourceId} → #${targetId}):`,
    "Next",
  );
  if (label === null) return;

  sourceNode.branches.push({
    conditionValue: label.trim() || "Next",
    next: targetId,
  });

  calculateAutoTreeLayout();
  render();
  if (activeNodeId === sourceId) openDrawer(sourceId);
  showToast(`Connected #${sourceId} → #${targetId}`, "success");
}

function hasChildNodes(nodeId) {
  const node = state.nodes.find((n) => n.id === nodeId);
  return Boolean(node && node.branches.some((b) => b.next !== null));
}

function deleteNode(id) {
  if (hasChildNodes(id)) {
    showToast(
      "Cannot delete a node that contains active sub-child connections.",
      "error",
    );
    return;
  }

  state.nodes = state.nodes.filter((node) => node.id !== id);
  state.nodes.forEach((node) => {
    node.branches = node.branches.filter((b) => b.next !== id);
  });
  delete nodeCompileErrors[id];
  if (activeNodeId === id) closeDrawer();
  if (selectedNodeId === id) {
    selectedNodeId = state.nodes[0]?.id ?? null;
  }
  calculateAutoTreeLayout();
  render();
  showToast(`Deleted Node #${id}`);
}

function wouldSplitTree(nodeId, branchIndex) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node || !node.branches[branchIndex]) return false;

  const targetNodeId = node.branches[branchIndex].next;
  if (targetNodeId === null) return false;

  const allTargets = new Set();
  state.nodes.forEach((n) => {
    n.branches.forEach((b) => {
      if (b.next !== null) allTargets.add(b.next);
    });
  });

  const rootNode =
    state.nodes.find((n) => !allTargets.has(n.id)) || state.nodes[0];
  if (!rootNode) return false;

  const visited = new Set([rootNode.id]);
  const queue = [rootNode.id];

  while (queue.length > 0) {
    const currId = queue.shift();
    const currNode = state.nodes.find((n) => n.id === currId);
    if (!currNode) continue;

    currNode.branches.forEach((b, idx) => {
      if (b.next !== null) {
        if (currId === nodeId && idx === branchIndex) return;
        if (!visited.has(b.next)) {
          visited.add(b.next);
          queue.push(b.next);
        }
      }
    });
  }

  return visited.size < state.nodes.length;
}

function addBranch(nodeId) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (node) {
    node.branches.push({ conditionValue: "Next", next: null });
    render();
    openDrawer(nodeId);
  }
}

function deleteBranch(nodeId, branchIndex) {
  if (wouldSplitTree(nodeId, branchIndex)) return;
  const node = state.nodes.find((n) => n.id === nodeId);
  if (node && node.branches[branchIndex] !== undefined) {
    node.branches.splice(branchIndex, 1);
    calculateAutoTreeLayout();
    render();
    openDrawer(nodeId);
  }
}

function updateBranch(nodeId, branchIndex, key, value) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node || !node.branches[branchIndex]) return;

  const processedValue =
    key === "next" ? (value === "null" ? null : Number(value)) : value;

  if (key === "next" && processedValue === null) {
    if (wouldSplitTree(nodeId, branchIndex)) {
      showToast(
        "Cannot unassign path: doing so isolates downstream nodes.",
        "error",
      );
      render();
      openDrawer(nodeId);
      return;
    }
  }

  node.branches[branchIndex][key] = processedValue;
  calculateAutoTreeLayout();
  render();
  openDrawer(nodeId);
}

function updateNodeName(nodeId, newName) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (node) {
    node.name = newName;
    const cardTitle = document.querySelector(
      `[data-card-id="${nodeId}"] .node-text-label`,
    );
    if (cardTitle) cardTitle.textContent = newName || `Node ${node.id}`;
    updateJSONPreview();
  }
}

function updateMetadata(nodeId, value) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (node) {
    node.metadata = value;
    compileNode(node);
    updateNodeCardStatus(nodeId);
    updateJSONPreview();
  }
}

// =========================================================
// Connect Arrow Interactive Mode
// =========================================================

function updateConnectUI() {
  const btn = document.getElementById("connect-mode-btn");
  const banner = document.getElementById("connect-banner");
  const bannerText = document.getElementById("connect-banner-text");

  btn.classList.toggle("active-mode", connectMode.active);
  workspace.classList.toggle("connect-cursor", connectMode.active);
  banner.classList.toggle("hidden", !connectMode.active);

  if (connectMode.active) {
    bannerText.textContent = connectMode.sourceId
      ? `Connect Mode: Click target node to link from #${connectMode.sourceId}`
      : "Connect Mode: Click source node";
  }

  document
    .querySelectorAll(".node-card")
    .forEach((c) => c.classList.remove("connect-source"));
  if (connectMode.active && connectMode.sourceId) {
    const srcCard = document.querySelector(
      `[data-card-id="${connectMode.sourceId}"]`,
    );
    if (srcCard) srcCard.classList.add("connect-source");
  }
}

function toggleConnectMode(startFromSelected = true) {
  if (connectMode.active) {
    cancelConnectMode();
    return;
  }
  connectMode.active = true;
  connectMode.sourceId =
    startFromSelected && selectedNodeId ? selectedNodeId : null;
  connectMode.mouseX = null;
  connectMode.mouseY = null;
  updateConnectUI();
  drawArrows();
}

function cancelConnectMode() {
  connectMode.active = false;
  connectMode.sourceId = null;
  connectMode.mouseX = null;
  connectMode.mouseY = null;
  updateConnectUI();
  drawArrows();
}

workspace.addEventListener("mousemove", (e) => {
  if (!connectMode.active || !connectMode.sourceId) return;
  const rect = canvasStage.getBoundingClientRect();
  connectMode.mouseX = (e.clientX - rect.left) / zoomLevel;
  connectMode.mouseY = (e.clientY - rect.top) / zoomLevel;
  drawArrows();
});

// =========================================================
// JS Compiler & Sandbox Dry-Run Engine
// =========================================================

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

function compileNode(node) {
  try {
    new AsyncFunction(
      "actions",
      "globalVars",
      "console",
      "window",
      node.metadata || "",
    );
    nodeCompileErrors[node.id] = null;
    return { ok: true, error: null };
  } catch (err) {
    nodeCompileErrors[node.id] = err.message;
    return { ok: false, error: err.message };
  }
}

function updateNodeCardStatus(nodeId) {
  const card = document.querySelector(`[data-card-id="${nodeId}"]`);
  if (!card) return;
  const err = nodeCompileErrors[nodeId];
  card.classList.toggle("has-error", Boolean(err));
  const icon = card.querySelector(".node-status-icon");
  if (icon) {
    icon.textContent = err ? "error" : "check_circle";
    icon.className = `material-symbols-outlined node-status-icon ${
      err ? "err" : "ok"
    }`;
    icon.title = err ? `Syntax Error: ${err}` : "Compiled OK";
  }

  const bar = document.getElementById("drawer-compile-bar");
  if (bar && activeNodeId === nodeId) {
    bar.className = `compile-status-bar ${err ? "err" : "ok"}`;
    bar.innerHTML = err
      ? `<span class="material-symbols-outlined">error</span><span>Compile Error: ${escapeHtml(err)}</span>`
      : `<span class="material-symbols-outlined">check_circle</span><span>JS Compiled Successfully</span>`;
  }
}

function appendConsoleLog(tag, message, level = "info") {
  const empty = consoleOutputEl.querySelector(".console-empty");
  if (empty) empty.remove();

  const entry = document.createElement("div");
  entry.className = `log-entry ${level}`;
  entry.innerHTML = `<span class="log-tag">[${escapeHtml(tag)}]</span><span>${escapeHtml(message)}</span>`;
  consoleOutputEl.appendChild(entry);
  consoleOutputEl.scrollTop = consoleOutputEl.scrollHeight;
}

function renderSandboxVars() {
  const entries = Object.entries(sandboxVars);
  if (entries.length === 0) {
    globalVarsViewEl.innerHTML =
      '<span class="vars-empty">No variables set yet.</span>';
    return;
  }
  globalVarsViewEl.innerHTML = entries
    .map(
      ([k, v]) =>
        `<div class="var-row"><span class="var-key">${escapeHtml(k)}</span><span class="var-val">${escapeHtml(JSON.stringify(v))}</span></div>`,
    )
    .join("");
}

function switchToConsoleTab() {
  if (!isInspectorOpen) setInspectorOpen(true);
  document.getElementById("tab-console-btn").click();
}

function compileAllNodes(showReport = true) {
  let errorCount = 0;
  state.nodes.forEach((node) => {
    const res = compileNode(node);
    if (!res.ok) {
      errorCount++;
      if (showReport) {
        appendConsoleLog(
          `Node ${node.id}`,
          `SyntaxError: ${res.error}`,
          "error",
        );
      }
    }
    updateNodeCardStatus(node.id);
  });

  const hudDot = document.querySelector(".dot-status");
  if (hudDot) {
    hudDot.className = `dot-status ${errorCount > 0 ? "err" : "ok"}`;
  }

  if (showReport) {
    switchToConsoleTab();
    if (errorCount === 0) {
      appendConsoleLog(
        "COMPILER",
        `All ${state.nodes.length} nodes compiled with 0 errors.`,
        "success",
      );
      showToast("All nodes compiled successfully!", "success");
    } else {
      showToast(`${errorCount} node(s) have JS syntax errors.`, "error");
    }
  }
  return errorCount === 0;
}

function createSandboxRuntime(nodeId) {
  const mockGlobalVars = {
    set(key, val) {
      sandboxVars[key] = val;
      renderSandboxVars();
      appendConsoleLog(
        `Node ${nodeId}`,
        `globalVars.set("${key}", ${JSON.stringify(val)})`,
        "action",
      );
    },
    async get(key) {
      const val = sandboxVars[key];
      appendConsoleLog(
        `Node ${nodeId}`,
        `globalVars.get("${key}") -> ${JSON.stringify(val)}`,
        "action",
      );
      return val;
    },
  };

  const mockActions = {
    openNewTab(url) {
      appendConsoleLog(`Node ${nodeId}`, `actions.openNewTab("${url}")`, "action");
    },
    async sleep(ms) {
      const capped = Math.min(Number(ms) || 0, 250);
      appendConsoleLog(
        `Node ${nodeId}`,
        `actions.sleep(${ms}) [simulated ${capped}ms]`,
        "action",
      );
      await new Promise((r) => setTimeout(r, capped));
    },
    async clickwait_onload(xpath) {
      appendConsoleLog(
        `Node ${nodeId}`,
        `actions.clickwait_onload("${xpath}")`,
        "action",
      );
    },
    write_value_to_xpath(xpath, value) {
      appendConsoleLog(
        `Node ${nodeId}`,
        `actions.write_value_to_xpath("${xpath}", "${value}")`,
        "action",
      );
    },
    write_to_xpath(xpath, value) {
      appendConsoleLog(
        `Node ${nodeId}`,
        `actions.write_to_xpath("${xpath}", "${value}")`,
        "action",
      );
    },
    getXpathFromElement(el) {
      const xpath = el ? "//a[@class='mock-xpath']" : "//mock[@id='element']";
      appendConsoleLog(
        `Node ${nodeId}`,
        `actions.getXpathFromElement() -> "${xpath}"`,
        "action",
      );
      return xpath;
    },
    getElementByXpath(xpath) {
      appendConsoleLog(
        `Node ${nodeId}`,
        `actions.getElementByXpath("${xpath}") -> MockElement`,
        "action",
      );
      return { href: "https://example.com/mock-download", innerText: "720p" };
    },
  };

  const mockConsole = {
    log(...args) {
      appendConsoleLog(
        `Node ${nodeId}`,
        args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "),
        "info",
      );
    },
    error(...args) {
      appendConsoleLog(`Node ${nodeId}`, args.join(" "), "error");
    },
  };

  return {
    mockActions,
    mockGlobalVars,
    mockConsole,
    mockWindow: { globalVars: mockGlobalVars },
  };
}

async function executeNodeInSandbox(node) {
  const compileResult = compileNode(node);
  if (!compileResult.ok) {
    appendConsoleLog(
      `Node ${node.id}`,
      `Compile Error: ${compileResult.error}`,
      "error",
    );
    return false;
  }

  const card = document.querySelector(`[data-card-id="${node.id}"]`);
  if (card) card.classList.add("active-run");

  try {
    const fn = new AsyncFunction(
      "actions",
      "globalVars",
      "console",
      "window",
      node.metadata || "",
    );
    const { mockActions, mockGlobalVars, mockConsole, mockWindow } =
      createSandboxRuntime(node.id);
    await fn(mockActions, mockGlobalVars, mockConsole, mockWindow);
    return true;
  } catch (runtimeErr) {
    appendConsoleLog(
      `Node ${node.id}`,
      `Runtime Note: ${runtimeErr.message}`,
      "error",
    );
    return false;
  } finally {
    if (card) card.classList.remove("active-run");
  }
}

async function dryRunEntireFlow() {
  switchToConsoleTab();
  sandboxVars = {};
  renderSandboxVars();
  appendConsoleLog("SANDBOX", "Starting dry-run flow...", "success");

  const allTargets = new Set();
  state.nodes.forEach((n) =>
    n.branches.forEach((b) => {
      if (b.next !== null) allTargets.add(b.next);
    }),
  );
  let current =
    state.nodes.find((n) => !allTargets.has(n.id)) || state.nodes[0];

  let stepLimit = 25;
  while (current && stepLimit-- > 0) {
    appendConsoleLog(
      "FLOW",
      `Executing Node ${current.id} (${current.name})`,
      "info",
    );
    await executeNodeInSandbox(current);

    const routeKey = sandboxVars.next;
    let nextBranch = current.branches.find(
      (b) => b.conditionValue === routeKey && b.next !== null,
    );
    if (
      !nextBranch &&
      current.branches.length === 1 &&
      current.branches[0].next !== null
    ) {
      nextBranch = current.branches[0];
    }

    if (!nextBranch) {
      appendConsoleLog("FLOW", `Flow finished at Node ${current.id}.`, "success");
      break;
    }

    appendConsoleLog(
      "ROUTE",
      `Transitioning [${nextBranch.conditionValue}] -> Node ${nextBranch.next}`,
      "action",
    );
    current = state.nodes.find((n) => n.id === nextBranch.next);
  }
}

// =========================================================
// JSON Preview & Unified Searchable Function Dropdown
// =========================================================

function updateJSONPreview() {
  const formattedScript = {};
  state.nodes.forEach((node) => {
    formattedScript[node.id] = {
      name: node.name,
      conditionalRoutes: node.branches.reduce((acc, b) => {
        if (b.next !== null) acc[b.conditionValue] = b.next;
        return acc;
      }, {}),
      metadata: node.metadata || "",
    };
  });
  jsonPreview.textContent = JSON.stringify(formattedScript, null, 2);
}

function setupUnifiedFunctionDropdown() {
  const input = document.getElementById("fn-combobox-input");
  const toggleBtn = document.getElementById("fn-combobox-toggle");
  const menu = document.getElementById("fn-combobox-menu");
  const wrapper = document.getElementById("fn-combobox");
  if (!input || !menu || !wrapper) return;

  let highlightedIndex = 0;
  let currentMatches = [...inbuiltFunctions];

  function renderMenu(filterText = "") {
    const q = filterText.trim().toLowerCase();
    currentMatches = inbuiltFunctions.filter(
      (fn) =>
        fn.label.toLowerCase().includes(q) ||
        fn.detail.toLowerCase().includes(q) ||
        fn.category.toLowerCase().includes(q),
    );
    highlightedIndex = 0;

    if (currentMatches.length === 0) {
      menu.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--text-muted)">No matching functions found.</div>`;
      return;
    }

    menu.innerHTML = currentMatches
      .map(
        (fn, idx) => `
        <button type="button" class="fn-item ${idx === 0 ? "active" : ""}" data-idx="${idx}">
          <div class="fn-item-top">
            <span class="fn-item-name">${escapeHtml(fn.label)}</span>
            <span class="fn-item-cat">${escapeHtml(fn.category)}</span>
          </div>
          <span class="fn-item-desc">${escapeHtml(fn.detail)}</span>
        </button>
      `,
      )
      .join("");

    menu.querySelectorAll(".fn-item").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        pickItem(Number(btn.getAttribute("data-idx")));
      });
    });
  }

  function openMenu() {
    renderMenu(input.value);
    menu.classList.remove("hidden");
  }

  function closeMenu() {
    menu.classList.add("hidden");
  }

  function pickItem(idx) {
    const fn = currentMatches[idx];
    if (!fn) return;
    insertCodeAtCursor(fn.plainText);
    input.value = "";
    closeMenu();
  }

  input.addEventListener("focus", openMenu);
  input.addEventListener("input", () => {
    renderMenu(input.value);
    menu.classList.remove("hidden");
  });

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (menu.classList.contains("hidden")) {
      input.focus();
      openMenu();
    } else {
      closeMenu();
    }
  });

  input.addEventListener("keydown", (e) => {
    if (menu.classList.contains("hidden")) {
      if (e.key === "ArrowDown") openMenu();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      highlightedIndex = Math.min(highlightedIndex + 1, currentMatches.length - 1);
      updateHighlight();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      highlightedIndex = Math.max(highlightedIndex - 1, 0);
      updateHighlight();
    } else if (e.key === "Enter") {
      e.preventDefault();
      pickItem(highlightedIndex);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      closeMenu();
    }
  });

  function updateHighlight() {
    menu.querySelectorAll(".fn-item").forEach((el, i) => {
      el.classList.toggle("active", i === highlightedIndex);
      if (i === highlightedIndex) el.scrollIntoView({ block: "nearest" });
    });
  }

  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target)) closeMenu();
  });
}

function openDrawer(nodeId) {
  activeNodeId = nodeId;
  selectedNodeId = nodeId;
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node) return;

  drawerTitle.textContent = `Configure Node #${node.id}`;
  drawerBody.innerHTML = "";

  let branchesHTML = "";
  node.branches.forEach((branch, idx) => {
    const causesSplit = wouldSplitTree(node.id, idx);
    let options = `<option value="null" ${branch.next === null ? "selected" : ""} ${
      causesSplit ? "disabled" : ""
    }>-- Choose Target --</option>`;

    state.nodes.forEach((target) => {
      if (target.id !== node.id) {
        options += `<option value="${target.id}" ${
          branch.next === target.id ? "selected" : ""
        }>${escapeHtml(target.name || "Node " + target.id)} (#${target.id})</option>`;
      }
    });

    const deleteDisabledAttr = causesSplit
      ? 'disabled title="Cannot delete: unlinking isolates downstream nodes"'
      : 'title="Remove Path"';

    branchesHTML += `
      <div class="branch-row" data-index="${idx}">
        <input type="text" class="branch-cond" value="${escapeHtml(
          branch.conditionValue,
        )}" placeholder="Condition Key">
        <select class="branch-target">${options}</select>
        <button class="delete-branch-btn" ${deleteDisabledAttr}>×</button>
      </div>
    `;
  });

  const isDeleteDisabled = hasChildNodes(node.id);
  const compileErr = nodeCompileErrors[node.id];

  drawerBody.innerHTML = `
    <div class="drawer-section">
      <label>Node Name / Label</label>
      <input type="text" id="node-name-input" value="${escapeHtml(
        node.name || "",
      )}" placeholder="Enter node name...">
      <div class="node-control-actions-row">
        <button id="add-child-node-btn" class="btn action-sub-btn">+ Add Child Node</button>
        <button id="delete-node-sidebar-btn" class="btn icon-danger-btn" ${
          isDeleteDisabled
            ? 'disabled title="Cannot delete a node with active child connections"'
            : 'title="Delete Node"'
        }>
          <span class="material-symbols-outlined">delete</span>
        </button>
      </div>
      ${
        isDeleteDisabled
          ? '<span class="disabled-warning-text">Cannot delete node while child paths are connected.</span>'
          : ""
      }
    </div>

    <div class="drawer-section">
      <label>Predefined Functions</label>
      <div id="fn-combobox" class="fn-combobox">
        <div class="fn-combobox-control">
          <span class="material-symbols-outlined fn-combobox-icon">search</span>
          <input
            type="text"
            id="fn-combobox-input"
            class="fn-combobox-input"
            placeholder="Search or select predefined function..."
            autocomplete="off"
          />
          <button
            type="button"
            id="fn-combobox-toggle"
            class="fn-combobox-toggle"
            aria-label="Toggle predefined functions"
          >
            <span class="material-symbols-outlined">expand_more</span>
          </button>
        </div>
        <div id="fn-combobox-menu" class="fn-combobox-menu hidden"></div>
      </div>
    </div>

    <div class="drawer-section">
      <div class="drawer-action-header">
        <label style="margin:0">Injected JavaScript</label>
        <div class="editor-action-btns">
          <button id="compile-node-btn" class="btn btn-mini">
            <span class="material-symbols-outlined">check</span>Compile JS
          </button>
          <button id="run-node-btn" class="btn btn-mini" style="color:var(--emerald)">
            <span class="material-symbols-outlined">play_arrow</span>Test Node
          </button>
        </div>
      </div>
      <div class="resizable-editor-wrapper">
        <div id="drawer-editor-container" class="editor-container"></div>
      </div>
      <div id="drawer-compile-bar" class="compile-status-bar ${
        compileErr ? "err" : "ok"
      }">
        <span class="material-symbols-outlined">${
          compileErr ? "error" : "check_circle"
        }</span>
        <span>${
          compileErr
            ? `Compile Error: ${escapeHtml(compileErr)}`
            : "JS Compiled Successfully"
        }</span>
      </div>
    </div>

    <div class="branches-section">
      <div class="section-title">
        <label style="margin:0">Conditional Paths</label>
        <button class="add-branch-inner-btn">+ Add Path</button>
      </div>
      <div class="branches-list">${branchesHTML}</div>
    </div>
  `;

  if (activeEditorInstance) activeEditorInstance.dispose();

  const container = document.getElementById("drawer-editor-container");
  activeEditorInstance = monaco.editor.create(container, {
    value: node.metadata,
    language: "javascript",
    theme: "vs-dark",
    minimap: { enabled: false },
    automaticLayout: true,
    fontFamily: "JetBrains Mono, monospace",
    fontSize: 12.5,
    lineNumbers: "on",
    folding: true,
    suggestOnTriggerCharacters: true,
  });

  activeEditorInstance.onDidChangeModelContent(() => {
    updateMetadata(node.id, activeEditorInstance.getValue());
  });

  setupUnifiedFunctionDropdown();

  document.getElementById("compile-node-btn").addEventListener("click", () => {
    const res = compileNode(node);
    updateNodeCardStatus(node.id);
    showToast(
      res.ok ? `Node ${node.id} compiled cleanly!` : `Syntax Error: ${res.error}`,
      res.ok ? "success" : "error",
    );
  });

  document.getElementById("run-node-btn").addEventListener("click", async () => {
    switchToConsoleTab();
    await executeNodeInSandbox(node);
  });

  document.getElementById("node-name-input").addEventListener("input", (e) => {
    updateNodeName(node.id, e.target.value);
  });

  document
    .getElementById("add-child-node-btn")
    .addEventListener("click", () => addChildNode(node.id));

  if (!isDeleteDisabled) {
    document
      .getElementById("delete-node-sidebar-btn")
      .addEventListener("click", () => {
        if (confirm(`Are you sure you want to delete Node ${node.id}?`)) {
          deleteNode(node.id);
        }
      });
  }

  drawerBody
    .querySelector(".add-branch-inner-btn")
    .addEventListener("click", () => addBranch(node.id));

  drawerBody.querySelectorAll(".branch-row").forEach((row) => {
    const idx = Number(row.getAttribute("data-index"));
    row
      .querySelector(".branch-cond")
      .addEventListener("change", (e) =>
        updateBranch(node.id, idx, "conditionValue", e.target.value),
      );
    row
      .querySelector(".branch-target")
      .addEventListener("change", (e) =>
        updateBranch(node.id, idx, "next", e.target.value),
      );
    const delBtn = row.querySelector(".delete-branch-btn");
    if (!delBtn.hasAttribute("disabled")) {
      delBtn.addEventListener("click", () => deleteBranch(node.id, idx));
    }
  });

  editDrawer.classList.add("open");
  editDrawer.setAttribute("aria-hidden", "false");
  selectNode(node.id);
}

function closeDrawer() {
  editDrawer.classList.remove("open");
  editDrawer.setAttribute("aria-hidden", "true");
  activeNodeId = null;
  if (activeEditorInstance) {
    activeEditorInstance.dispose();
    activeEditorInstance = null;
  }
}

// =========================================================
// HiDPI Rounded Orthogonal Arrows (Unbounded Coordinates)
// =========================================================

function drawRoundedOrthogonalPath(ctx, points, maxRadius = 10) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    const r = Math.min(maxRadius, d1 / 2, d2 / 2);

    if (r < 1) {
      ctx.lineTo(curr.x, curr.y);
    } else {
      ctx.arcTo(curr.x, curr.y, next.x, next.y, r);
    }
  }

  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArrows() {
  const xs = state.nodes.map((n) => n.x);
  const ys = state.nodes.map((n) => n.y);
  if (connectMode.active && connectMode.mouseX !== null) {
    xs.push(connectMode.mouseX);
    ys.push(connectMode.mouseY);
  }

  const minX = Math.min(0, ...(xs.length ? xs.map((x) => x - 220) : [0]));
  const minY = Math.min(0, ...(ys.length ? ys.map((y) => y - 180) : [0]));
  const maxX = Math.max(
    workspace.clientWidth || 1000,
    ...(xs.length ? xs.map((x) => x + NODE_WIDTH + 260) : [1000]),
  );
  const maxY = Math.max(
    workspace.clientHeight || 800,
    ...(ys.length ? ys.map((y) => y + 240) : [800]),
  );

  const width = maxX - minX;
  const height = maxY - minY;
  const dpr = window.devicePixelRatio || 1;

  canvas.style.left = `${minX}px`;
  canvas.style.top = `${minY}px`;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, -minX * dpr, -minY * dpr);
  ctx.clearRect(minX, minY, width, height);

  const incomingEdgesByTarget = {};
  state.nodes.forEach((srcNode) => {
    const srcCard = document.querySelector(`[data-card-id="${srcNode.id}"]`);
    if (!srcCard) return;
    const srcCenterX = srcCard.offsetLeft + srcCard.offsetWidth / 2;

    srcNode.branches.forEach((branch, branchIdx) => {
      if (branch.next === null) return;
      if (!incomingEdgesByTarget[branch.next]) {
        incomingEdgesByTarget[branch.next] = [];
      }
      incomingEdgesByTarget[branch.next].push({
        sourceId: srcNode.id,
        branchIdx,
        srcCenterX,
      });
    });
  });

  Object.values(incomingEdgesByTarget).forEach((arr) => {
    arr.sort((a, b) => a.srcCenterX - b.srcCenterX || a.sourceId - b.sourceId);
  });

  const colorPalette = ["#6366f1", "#10b981", "#06b6d4", "#f59e0b", "#ec4899"];
  const pendingLabels = [];

  state.nodes.forEach((node, nodeIdx) => {
    const sourceCard = document.querySelector(`[data-card-id="${node.id}"]`);
    if (!sourceCard) return;

    const activeBranches = node.branches
      .map((branch, branchIdx) => {
        if (branch.next === null) return null;
        const targetCard = document.querySelector(
          `[data-card-id="${branch.next}"]`,
        );
        if (!targetCard) return null;
        return {
          branch,
          branchIdx,
          targetCard,
          tgtCenterX: targetCard.offsetLeft + targetCard.offsetWidth / 2,
          tgtTop: targetCard.offsetTop,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.tgtCenterX - b.tgtCenterX || a.tgtTop - b.tgtTop);

    const totalBranches = activeBranches.length;

    activeBranches.forEach((item, visualIdx) => {
      const { branch, branchIdx, targetCard } = item;

      const segmentSrc = sourceCard.offsetWidth / (totalBranches + 1);
      const startX = sourceCard.offsetLeft + segmentSrc * (visualIdx + 1);
      const startY = sourceCard.offsetTop + sourceCard.offsetHeight;

      const incomingList = incomingEdgesByTarget[branch.next] || [];
      const totalInputs = incomingList.length || 1;
      const inputIdx = Math.max(
        0,
        incomingList.findIndex(
          (e) => e.sourceId === node.id && e.branchIdx === branchIdx,
        ),
      );

      const segmentTgt = targetCard.offsetWidth / (totalInputs + 1);
      const endX = targetCard.offsetLeft + segmentTgt * (inputIdx + 1);
      const endY = targetCard.offsetTop;

      const strokeColor =
        colorPalette[(visualIdx + nodeIdx) % colorPalette.length];

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.25;

      const verticalDelta = endY - startY;
      const isBackwardsOrSameLevel = verticalDelta <= 40;

      let labelX;
      let labelY;

      if (isBackwardsOrSameLevel) {
        const furthestRight = Math.max(
          sourceCard.offsetLeft + sourceCard.offsetWidth,
          targetCard.offsetLeft + targetCard.offsetWidth,
        );
        const rightBypassHighway = furthestRight + 42 + visualIdx * 18;
        const firstBreakY = startY + 22 + visualIdx * 6;
        const returnBreakY = endY - 22 - inputIdx * 6;

        drawRoundedOrthogonalPath(ctx, [
          { x: startX, y: startY },
          { x: startX, y: firstBreakY },
          { x: rightBypassHighway, y: firstBreakY },
          { x: rightBypassHighway, y: returnBreakY },
          { x: endX, y: returnBreakY },
          { x: endX, y: endY },
        ]);

        labelX = rightBypassHighway;
        labelY = (firstBreakY + returnBreakY) / 2;
      } else if (Math.abs(endX - startX) < 3) {
        drawRoundedOrthogonalPath(ctx, [
          { x: startX, y: startY },
          { x: endX, y: endY },
        ]);
        labelX = startX;
        labelY = startY + verticalDelta * 0.5;
      } else {
        const offsetFromCenter = visualIdx - (totalBranches - 1) / 2;
        const midY = startY + verticalDelta * 0.5 + offsetFromCenter * 10;

        drawRoundedOrthogonalPath(ctx, [
          { x: startX, y: startY },
          { x: startX, y: midY },
          { x: endX, y: midY },
          { x: endX, y: endY },
        ]);

        labelX = startX + (endX - startX) * 0.5;
        labelY = midY;
      }

      const arrowSize = 5;
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - arrowSize, endY - arrowSize * 1.6);
      ctx.lineTo(endX + arrowSize, endY - arrowSize * 1.6);
      ctx.closePath();
      ctx.fillStyle = strokeColor;
      ctx.fill();

      pendingLabels.push({
        text: `${branch.conditionValue}`,
        x: labelX,
        y: labelY,
        color: strokeColor,
      });
    });
  });

  pendingLabels.forEach((lbl) => {
    ctx.save();
    ctx.font = "600 11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const metrics = ctx.measureText(lbl.text);
    const pillW = metrics.width + 14;
    const pillH = 18;

    ctx.fillStyle = "#111724";
    ctx.strokeStyle = lbl.color;
    ctx.lineWidth = 1.25;
    drawRoundedRectPath(
      ctx,
      lbl.x - pillW / 2,
      lbl.y - pillH / 2,
      pillW,
      pillH,
      9,
    );
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(lbl.text, lbl.x, lbl.y + 0.5);
    ctx.restore();
  });

  if (
    connectMode.active &&
    connectMode.sourceId &&
    connectMode.mouseX !== null
  ) {
    const srcCard = document.querySelector(
      `[data-card-id="${connectMode.sourceId}"]`,
    );
    if (srcCard) {
      const sx = srcCard.offsetLeft + srcCard.offsetWidth / 2;
      const sy = srcCard.offsetTop + srcCard.offsetHeight;
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(connectMode.mouseX, connectMode.mouseY);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function render() {
  treeContainer.innerHTML = "";
  document.getElementById("node-count-label").textContent = `${
    state.nodes.length
  } Node${state.nodes.length === 1 ? "" : "s"}`;

  state.nodes.forEach((node) => {
    const hasErr = Boolean(nodeCompileErrors[node.id]);
    const card = document.createElement("div");
    card.className = "node-card";
    if (selectedNodeId === node.id || activeNodeId === node.id) {
      card.classList.add("selected");
    }
    if (connectMode.active && connectMode.sourceId === node.id) {
      card.classList.add("connect-source");
    }
    if (hasErr) card.classList.add("has-error");

    card.style.left = `${node.x}px`;
    card.style.top = `${node.y}px`;
    card.setAttribute("data-card-id", node.id);

    card.innerHTML = `
      <div class="node-card-header">
        <span class="node-id-badge">#${node.id}</span>
        <span class="material-symbols-outlined node-status-icon ${
          hasErr ? "err" : "ok"
        }" title="${
          hasErr ? escapeHtml(nodeCompileErrors[node.id]) : "Compiled OK"
        }">
          ${hasErr ? "error" : "check_circle"}
        </span>
      </div>
      <div class="node-compact-title">
        <span class="material-symbols-outlined icon">account_tree</span>
        <span class="node-text-label">${escapeHtml(
          node.name || "Node " + node.id,
        )}</span>
      </div>
    `;

    attachNodeDragHandlers(card, node);

    card.addEventListener("click", (e) => {
      e.stopPropagation();
      if (suppressNextCardClick) return;
      if (connectMode.active) {
        if (!connectMode.sourceId) {
          connectMode.sourceId = node.id;
          updateConnectUI();
          drawArrows();
        } else {
          const src = connectMode.sourceId;
          cancelConnectMode();
          connectNodes(src, node.id);
        }
        return;
      }
      openDrawer(node.id);
    });

    treeContainer.appendChild(card);
  });

  updateJSONPreview();
  requestAnimationFrame(drawArrows);
}

function loadScriptObject(scriptObj) {
  state.nodes = Object.entries(scriptObj).map(([id, node]) => ({
    id: Number(id),
    name: node.name || `Node Step ${id}`,
    metadata: node.metadata || "",
    branches: Object.entries(node.conditionalRoutes || {}).map(
      ([conditionValue, next]) => ({ conditionValue, next }),
    ),
    x: 0,
    y: 0,
  }));
  state.nextIdCounter = Math.max(1000, ...state.nodes.map((n) => n.id)) + 1;
  selectedNodeId = state.nodes[0]?.id ?? null;
  panX = 0;
  panY = 0;
  zoomLevel = 1;
  applyStageTransform(false);
  closeDrawer();
  compileAllNodes(false);
  calculateAutoTreeLayout();
  render();
}

// =========================================================
// Cloud Save & Controls
// =========================================================

async function saveScriptToCloud(fileName, scriptText) {
  const base = cloudConfig.baseUrl.replace(/\/$/, "");
  const url = `${base}/${encodeURIComponent(fileName)}`;

  const headers = { "Content-Type": "application/json" };
  if (cloudConfig.authToken) {
    headers["Authorization"] = cloudConfig.authToken.startsWith("Bearer ")
      ? cloudConfig.authToken
      : `Bearer ${cloudConfig.authToken}`;
  }

  const response = await fetch(url, {
    method: "PUT",
    mode: "cors",
    headers,
    body: scriptText,
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(errorBody || `Cloud save failed (${response.status})`);
  }
  return response;
}

async function triggerCloudSave() {
  const selectedBot = document.getElementById("bot-select").value;
  const targetName =
    selectedBot && selectedBot !== "create" ? selectedBot : cloudConfig.fileName;

  const scriptText = jsonPreview.textContent.trim();
  if (!scriptText || scriptText === "{}") {
    showToast("Build a workflow before saving.", "error");
    return;
  }

  try {
    JSON.parse(scriptText);
    await saveScriptToCloud(targetName, scriptText);
    showToast(`Saved ${targetName} to cloud successfully!`, "success");
  } catch (error) {
    localStorage.setItem(`arpa_cloud_backup_${targetName}`, scriptText);
    showToast(
      `Cloud PUT failed (${error.message}). Saved local snapshot backup instead.`,
      "error",
    );
  }
}

function triggerDownloadJson() {
  const fileName =
    document.getElementById("bot-select").value &&
    document.getElementById("bot-select").value !== "create"
      ? document.getElementById("bot-select").value
      : cloudConfig.fileName || "script.json";

  const blob = new Blob([jsonPreview.textContent], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const dlAnchor = document.createElement("a");
  dlAnchor.href = url;
  dlAnchor.download = fileName;
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();
  URL.revokeObjectURL(url);
  showToast(`Downloaded ${fileName}`, "success");
}

// Tabs
document.getElementById("tab-json-btn").addEventListener("click", () => {
  document.getElementById("tab-json-btn").classList.add("active");
  document.getElementById("tab-console-btn").classList.remove("active");
  document.getElementById("json-panel").classList.add("active");
  document.getElementById("console-panel").classList.remove("active");
});

document.getElementById("tab-console-btn").addEventListener("click", () => {
  document.getElementById("tab-console-btn").classList.add("active");
  document.getElementById("tab-json-btn").classList.remove("active");
  document.getElementById("console-panel").classList.add("active");
  document.getElementById("json-panel").classList.remove("active");
});

document.getElementById("clear-console-btn").addEventListener("click", () => {
  consoleOutputEl.innerHTML =
    '<div class="console-empty">Console cleared.</div>';
});

// Zoom & Auto-Layout Controls
document
  .getElementById("zoom-in-btn")
  .addEventListener("click", () => applyZoom(zoomLevel + 0.12));
document
  .getElementById("zoom-out-btn")
  .addEventListener("click", () => applyZoom(zoomLevel - 0.12));
document.getElementById("zoom-reset-btn").addEventListener("click", () => {
  zoomLevel = 1;
  panX = 0;
  panY = 0;
  applyStageTransform(true);
});
document.getElementById("auto-layout-btn").addEventListener("click", () => {
  calculateAutoTreeLayout();
  panX = 0;
  panY = 0;
  applyStageTransform(true);
  render();
  showToast("Tree layout reset.", "success");
});

// Topbar Buttons
document.getElementById("add-node-btn").addEventListener("click", () => {
  if (selectedNodeId && state.nodes.some((node) => node.id === selectedNodeId)) {
    addChildNode(selectedNodeId);
  } else {
    const node = createNewNode();
    openDrawer(node.id);
  }
});

document
  .getElementById("connect-mode-btn")
  .addEventListener("click", () => toggleConnectMode(false));

document
  .getElementById("cancel-connect-btn")
  .addEventListener("click", cancelConnectMode);

document
  .getElementById("compile-all-btn")
  .addEventListener("click", () => compileAllNodes(true));

document
  .getElementById("run-flow-btn")
  .addEventListener("click", () => dryRunEntireFlow());

document.getElementById("load-sample-btn").addEventListener("click", () => {
  loadScriptObject(SAMPLE_MOVIESMOD_SCRIPT);
  showToast("Loaded sample: moviesmod_script_test.json", "success");
});

document.getElementById("upload-json-btn").addEventListener("click", () => {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        loadScriptObject(imported);
        cloudConfig.fileName = file.name;
        showToast(`Imported ${file.name}`, "success");
      } catch {
        showToast("Failed to load script: Invalid JSON format.", "error");
      }
    };
    reader.readAsText(file);
  };
  input.click();
});

document
  .getElementById("download-json-btn")
  .addEventListener("click", triggerDownloadJson);

document
  .getElementById("save-cloud-json-btn")
  .addEventListener("click", triggerCloudSave);

document.getElementById("reset-json-btn").addEventListener("click", () => {
  if (confirm("Are you sure you want to reset the script workflow?")) {
    closeDrawer();
    state.nodes = JSON.parse(JSON.stringify(initial_state.nodes));
    state.nextIdCounter = initial_state.nextIdCounter;
    selectedNodeId = state.nodes[0]?.id ?? null;
    panX = 0;
    panY = 0;
    zoomLevel = 1;
    applyStageTransform(true);
    compileAllNodes(false);
    calculateAutoTreeLayout();
    render();
    showToast("Workflow reset to initial state.");
  }
});

document.getElementById("copy-json-btn").addEventListener("click", async () => {
  const copyIcon = document.getElementById("copyIcon");
  await navigator.clipboard.writeText(jsonPreview.textContent);
  copyIcon.textContent = "check";
  showToast("JSON copied to clipboard!", "success");
  setTimeout(() => {
    copyIcon.textContent = "content_copy";
  }, 2000);
});

// Modals
const cloudModal = document.getElementById("cloud-modal");
const shortcutsModal = document.getElementById("shortcuts-modal");

function openCloudModal() {
  document.getElementById("cloud-endpoint-input").value = cloudConfig.baseUrl;
  document.getElementById("cloud-filename-input").value = cloudConfig.fileName;
  document.getElementById("cloud-auth-input").value = cloudConfig.authToken;
  cloudModal.classList.remove("hidden");
}
function closeCloudModal() {
  cloudModal.classList.add("hidden");
}

document.getElementById("cloud-settings-btn").addEventListener("click", openCloudModal);
document.getElementById("close-cloud-modal-btn").addEventListener("click", closeCloudModal);
document.getElementById("cancel-cloud-modal-btn").addEventListener("click", closeCloudModal);

document.getElementById("save-cloud-modal-btn").addEventListener("click", () => {
  cloudConfig.baseUrl =
    document.getElementById("cloud-endpoint-input").value.trim() ||
    cloudConfig.baseUrl;
  cloudConfig.fileName =
    document.getElementById("cloud-filename-input").value.trim() ||
    "rpa_script.json";
  cloudConfig.authToken = document
    .getElementById("cloud-auth-input")
    .value.trim();

  localStorage.setItem("arpa_cloud_url", cloudConfig.baseUrl);
  localStorage.setItem("arpa_cloud_filename", cloudConfig.fileName);
  localStorage.setItem("arpa_cloud_token", cloudConfig.authToken);
  closeCloudModal();
  showToast("Cloud settings saved.", "success");
});

document.getElementById("shortcuts-btn").addEventListener("click", () => {
  shortcutsModal.classList.toggle("hidden");
});
document
  .getElementById("close-shortcuts-modal-btn")
  .addEventListener("click", () => shortcutsModal.classList.add("hidden"));

// =========================================================
// Global Developer Keyboard Shortcuts
// =========================================================

function isTypingInField(target) {
  if (!target) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  if (target.closest && target.closest(".monaco-editor")) return true;
  return false;
}

document.addEventListener("keydown", (e) => {
  const isMod = e.ctrlKey || e.metaKey;

  if (isMod && e.key.toLowerCase() === "f") {
    e.preventDefault();
    const searchInput = document.getElementById("node-search-input");
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
    return;
  }
  if (isMod && e.key.toLowerCase() === "j") {
    e.preventDefault();
    setInspectorOpen(!isInspectorOpen);
    return;
  }
  if (isMod && e.key.toLowerCase() === "s") {
    e.preventDefault();
    triggerCloudSave();
    return;
  }
  if (isMod && e.key.toLowerCase() === "d") {
    e.preventDefault();
    triggerDownloadJson();
    return;
  }
  if (isMod && e.key.toLowerCase() === "b") {
    e.preventDefault();
    compileAllNodes(true);
    return;
  }
  if (isMod && e.key === "Enter") {
    e.preventDefault();
    dryRunEntireFlow();
    return;
  }

  if (e.key === "Escape") {
    if (connectMode.active) {
      cancelConnectMode();
      return;
    }
    if (!shortcutsModal.classList.contains("hidden")) {
      shortcutsModal.classList.add("hidden");
      return;
    }
    if (!cloudModal.classList.contains("hidden")) {
      closeCloudModal();
      return;
    }
    if (editDrawer.classList.contains("open")) {
      closeDrawer();
    }
    return;
  }

  if (isTypingInField(e.target)) return;

  const key = e.key.toLowerCase();

  if (e.key === "/") {
    e.preventDefault();
    const searchInput = document.getElementById("node-search-input");
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
  } else if (key === "n") {
    e.preventDefault();
    const parentId = activeNodeId || selectedNodeId;
    const childNode = state.nodes.some((node) => node.id === parentId)
      ? addChildNode(parentId)
      : null;
    if (childNode) {
      showToast(`Created Node #${childNode.id} connected to #${parentId}`, "success");
    } else {
      const node = createNewNode();
      openDrawer(node.id);
      showToast(`Created Node #${node.id}`, "success");
    }
  } else if (key === "a") {
    e.preventDefault();
    const targetId = activeNodeId || selectedNodeId;
    if (targetId) {
      addChildNode(targetId);
    } else {
      showToast("Select a parent node first.", "error");
    }
  } else if (key === "c") {
    e.preventDefault();
    toggleConnectMode(true);
  } else if (key === "e" || e.key === "Enter") {
    if (selectedNodeId) {
      e.preventDefault();
      openDrawer(selectedNodeId);
    }
  } else if (e.key === "Delete" || e.key === "Backspace") {
    const targetId = activeNodeId || selectedNodeId;
    if (targetId) {
      e.preventDefault();
      if (hasChildNodes(targetId)) {
        showToast(
          "Cannot delete node while child paths are connected.",
          "error",
        );
      } else if (confirm(`Delete Node #${targetId}?`)) {
        deleteNode(targetId);
      }
    }
  } else if (e.key === "+" || e.key === "=") {
    e.preventDefault();
    applyZoom(zoomLevel + 0.12);
  } else if (e.key === "-") {
    e.preventDefault();
    applyZoom(zoomLevel - 0.12);
  } else if (e.key === "0") {
    e.preventDefault();
    zoomLevel = 1;
    panX = 0;
    panY = 0;
    applyStageTransform(true);
  } else if (e.key === "?") {
    e.preventDefault();
    shortcutsModal.classList.toggle("hidden");
  }
});

// GitHub Bot Manifest Loader
document.addEventListener("DOMContentLoaded", async () => {
  const botSelect = document.getElementById("bot-select");
  try {
    const manifest = await fetch(`${GITHUB_BASE_URL}/manifest.json`).then((r) =>
      r.json(),
    );
    bot_list = manifest?.bot_list || [];
  } catch (error) {
    console.warn("Could not fetch remote manifest.json:", error);
  }

  botSelect.innerHTML = '<option value="">-- Select a Bot --</option>';
  bot_list.forEach((bot) => {
    const option = document.createElement("option");
    option.value = bot;
    option.textContent = bot.split(".")[0];
    botSelect.appendChild(option);
  });

  const createOpt = document.createElement("option");
  createOpt.value = "create";
  createOpt.textContent = "+ Create New Bot";
  botSelect.appendChild(createOpt);
});

document.getElementById("bot-select").addEventListener("change", async (e) => {
  const selectedBot = e.target.value;
  if (!selectedBot) return;

  if (bot_list.includes(selectedBot)) {
    try {
      const script = await fetch(`${GITHUB_BASE_URL}/${selectedBot}`).then(
        (res) => res.json(),
      );
      cloudConfig.fileName = selectedBot;
      loadScriptObject(script);
      showToast(`Loaded ${selectedBot}`, "success");
    } catch {
      showToast(`Failed to load ${selectedBot}`, "error");
    }
  } else if (selectedBot === "create") {
    const newBotName = prompt("Enter the name for the new bot (without .json):");
    if (newBotName) {
      const newBotFileName = `${newBotName.trim()}.json`;
      bot_list.push(newBotFileName);
      cloudConfig.fileName = newBotFileName;

      const botSelect = document.getElementById("bot-select");
      const newOption = document.createElement("option");
      newOption.value = newBotFileName;
      newOption.textContent = newBotName.trim();
      botSelect.firstElementChild.insertAdjacentElement("afterend", newOption);
      botSelect.value = newBotFileName;

      state.nodes = JSON.parse(JSON.stringify(default_state.nodes));
      state.nextIdCounter = default_state.nextIdCounter;
      selectedNodeId = state.nodes[0]?.id ?? null;
      panX = 0;
      panY = 0;
      zoomLevel = 1;
      applyStageTransform(false);
      closeDrawer();
      compileAllNodes(false);
      calculateAutoTreeLayout();
      render();
      showToast(`Created workspace for ${newBotFileName}`, "success");
    } else {
      e.target.value = "";
    }
  }
});

init();