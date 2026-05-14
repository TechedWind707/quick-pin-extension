const STORAGE_KEY = "quickPinBookmarks";

const currentTitleEl = document.querySelector("#currentTitle");
const currentUrlEl = document.querySelector("#currentUrl");
const pinButton = document.querySelector("#pinButton");
const manualPinForm = document.querySelector("#manualPinForm");
const manualTitleInput = document.querySelector("#manualTitle");
const manualUrlInput = document.querySelector("#manualUrl");
const loadBrowserBookmarksButton = document.querySelector("#loadBrowserBookmarks");
const browserBookmarkSearch = document.querySelector("#browserBookmarkSearch");
const browserBookmarkList = document.querySelector("#browserBookmarkList");
const statusEl = document.querySelector("#status");
const searchInput = document.querySelector("#searchInput");
const pinList = document.querySelector("#pinList");
const emptyState = document.querySelector("#emptyState");
const pinCount = document.querySelector("#pinCount");

let currentTab = null;
let bookmarks = [];
let browserBookmarks = [];

// Reads the currently active tab so the popup can show and save that page.
async function loadCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTab = tab || null;

  if (!currentTab || !currentTab.url) {
    currentTitleEl.textContent = "No active page found.";
    currentUrlEl.textContent = "";
    pinButton.disabled = true;
    return;
  }

  currentTitleEl.textContent = currentTab.title || "Untitled page";
  currentUrlEl.textContent = currentTab.url;
}

// Loads saved bookmarks from local extension storage.
async function loadBookmarks() {
  const result = await chrome.storage.local.get({ [STORAGE_KEY]: [] });
  bookmarks = result[STORAGE_KEY];
  renderBookmarks();
}

// Stores the full bookmark list after an add or delete.
async function saveBookmarks(nextBookmarks) {
  bookmarks = nextBookmarks;
  await chrome.storage.local.set({ [STORAGE_KEY]: bookmarks });
  renderBookmarks();
}

// Saves the current tab unless this exact URL is already pinned.
async function pinCurrentPage() {
  if (!currentTab || !currentTab.url) {
    showStatus("Nothing to pin on this tab.");
    return;
  }

  await addBookmark(currentTab.title || currentTab.url, currentTab.url);
}

// Pins a typed URL, using the optional title field when provided.
async function pinManualUrl(event) {
  event.preventDefault();

  const normalizedUrl = normalizeLaunchValue(manualUrlInput.value);

  if (!normalizedUrl) {
    showStatus("Enter a valid URL or javascript snippet.");
    return;
  }

  const title = manualTitleInput.value.trim() || normalizedUrl;
  const didSave = await addBookmark(title, normalizedUrl);

  if (didSave) {
    manualTitleInput.value = "";
    manualUrlInput.value = "";
  }
}

// Adds a bookmark after checking for duplicate URLs.
async function addBookmark(title, url) {
  const alreadyPinned = bookmarks.some((bookmark) => bookmark.url === url);

  if (alreadyPinned) {
    showStatus("Already pinned.");
    return false;
  }

  const bookmark = {
    id: crypto.randomUUID(),
    title,
    url,
    kind: getLaunchKind(url),
    createdAt: Date.now()
  };

  await saveBookmarks([bookmark, ...bookmarks]);
  showStatus("✅ Pinned!", true);
  return true;
}

// Accepts browser-like URL input and snippet/bookmarklet values.
function normalizeLaunchValue(value) {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return "";
  }

  if (isJavaScriptSnippet(trimmedValue)) {
    return trimmedValue;
  }

  const urlWithProtocol = /^[a-z][a-z\d+.-]*:/i.test(trimmedValue)
    ? trimmedValue
    : `https://${trimmedValue}`;

  try {
    return new URL(urlWithProtocol).href;
  } catch {
    return "";
  }
}

// Tags saved entries so the UI can describe URLs and snippets differently.
function getLaunchKind(url) {
  return isJavaScriptSnippet(url) ? "snippet" : "url";
}

// Checks for bookmarklet-style snippets.
function isJavaScriptSnippet(value) {
  return value.trim().toLowerCase().startsWith("javascript:");
}

// Loads browser's existing bookmark tree so selected items can become Quick Pins.
async function loadBrowserBookmarks() {
  const bookmarkTree = await chrome.bookmarks.getTree();
  browserBookmarks = flattenBrowserBookmarks(bookmarkTree);

  browserBookmarkSearch.hidden = false;
  browserBookmarkList.hidden = false;
  renderBrowserBookmarks();
  showStatus(`Loaded ${browserBookmarks.length} browser bookmarks.`);
}

// Turns browser's nested bookmark folders into a flat list of bookmark links.
function flattenBrowserBookmarks(nodes) {
  const flattenedBookmarks = [];

  for (const node of nodes) {
    if (node.url) {
      flattenedBookmarks.push({
        title: node.title || node.url,
        url: node.url
      });
    }

    if (node.children) {
      flattenedBookmarks.push(...flattenBrowserBookmarks(node.children));
    }
  }

  return flattenedBookmarks;
}

// Renders a searchable import list from the user's existing browser bookmarks.
function renderBrowserBookmarks() {
  const searchTerm = browserBookmarkSearch.value.trim().toLowerCase();
  const filteredBookmarks = browserBookmarks
    .filter((bookmark) => {
      const title = bookmark.title.toLowerCase();
      const url = bookmark.url.toLowerCase();
      return !searchTerm || title.includes(searchTerm) || url.includes(searchTerm);
    })
    .slice(0, 50);

  browserBookmarkList.replaceChildren();

  if (filteredBookmarks.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "empty-state";
    emptyItem.textContent = "No matching browser bookmarks.";
    browserBookmarkList.append(emptyItem);
    return;
  }

  for (const bookmark of filteredBookmarks) {
    browserBookmarkList.append(createBrowserBookmarkItem(bookmark));
  }
}

// Builds one browser bookmark import row with an add button.
function createBrowserBookmarkItem(bookmark) {
  const item = document.createElement("li");
  item.className = "bookmark-import-item";

  const details = document.createElement("span");
  details.className = "pin-link";

  const title = document.createElement("span");
  title.className = "pin-title";
  title.textContent = bookmark.title;

  const url = document.createElement("span");
  url.className = "pin-url";
  url.textContent = bookmark.url;

  const addButton = document.createElement("button");
  addButton.className = "add-bookmark-button";
  addButton.type = "button";
  addButton.title = "Add to Quick Pin";
  addButton.setAttribute("aria-label", `Add ${bookmark.title} to Quick Pin`);
  addButton.textContent = "+";

  details.append(title, url);
  item.append(details, addButton);

  addButton.addEventListener("click", () => {
    addBookmark(bookmark.title, bookmark.url);
  });

  return item;
}

// Removes one bookmark by id and immediately refreshes the list.
async function deleteBookmark(bookmarkId) {
  const nextBookmarks = bookmarks.filter((bookmark) => bookmark.id !== bookmarkId);
  await saveBookmarks(nextBookmarks);
  showStatus("Pin deleted.");
}

// Launches a saved pin as either a new tab or a snippet on the active tab.
async function launchBookmark(bookmark) {
  if (isJavaScriptSnippet(bookmark.url)) {
    await runSnippetOnActiveTab(bookmark.url);
    return;
  }

  await openBookmark(bookmark.url);
}

// Opens a normal saved bookmark in a new tab.
async function openBookmark(url) {
  await chrome.tabs.create({ url });
}

// Runs a javascript: bookmarklet-style snippet against the current active tab.
async function runSnippetOnActiveTab(snippetUrl) {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!activeTab?.id) {
    showStatus("No active tab for snippet.");
    return;
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: activeTab.id },
      world: "MAIN",
      func: (snippet) => {
        const rawCode = snippet.replace(/^javascript:/i, "");
        let code = rawCode;

        try {
          code = decodeURIComponent(rawCode);
        } catch {
          code = rawCode;
        }

        new Function(code)();
      },
      args: [snippetUrl]
    });

    showStatus("Snippet ran.", true);
  } catch (error) {
    showStatus("Snippet could not run on this page.");
    console.error(error);
  }
}

// Filters pins by title or URL using the current search field value.
function getFilteredBookmarks() {
  const searchTerm = searchInput.value.trim().toLowerCase();

  if (!searchTerm) {
    return bookmarks;
  }

  return bookmarks.filter((bookmark) => {
    const title = bookmark.title.toLowerCase();
    const url = bookmark.url.toLowerCase();
    return title.includes(searchTerm) || url.includes(searchTerm);
  });
}

// Renders the bookmark rows from the current in-memory bookmark list.
function renderBookmarks() {
  const filteredBookmarks = getFilteredBookmarks();

  pinList.replaceChildren();
  pinCount.textContent = `${bookmarks.length} ${bookmarks.length === 1 ? "pin" : "pins"}`;
  emptyState.hidden = filteredBookmarks.length > 0;
  emptyState.textContent = bookmarks.length === 0 ? "No pins yet." : "No matching pins.";

  for (const bookmark of filteredBookmarks) {
    pinList.append(createBookmarkItem(bookmark));
  }
}

// Builds one bookmark row with a clickable title and a delete button.
function createBookmarkItem(bookmark) {
  const item = document.createElement("li");
  item.className = "pin-item";

  const link = document.createElement("a");
  link.className = "pin-link";
  link.href = "#";
  link.title = bookmark.url;

  const title = document.createElement("span");
  title.className = "pin-title";
  title.textContent = bookmark.title;

  const url = document.createElement("span");
  url.className = "pin-url";
  url.textContent = isJavaScriptSnippet(bookmark.url) ? "JavaScript snippet" : bookmark.url;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.title = "Delete pin";
  deleteButton.setAttribute("aria-label", `Delete ${bookmark.title}`);
  deleteButton.textContent = "🗑";

  link.append(title, url);
  item.append(link, deleteButton);

  link.addEventListener("click", (event) => {
    event.preventDefault();
    launchBookmark(bookmark);
  });

  deleteButton.addEventListener("click", () => {
    deleteBookmark(bookmark.id);
  });

  return item;
}

// Shows short feedback after saving, duplicate attempts, and deletes.
function showStatus(message, isSuccess = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("success", isSuccess);

  window.clearTimeout(showStatus.timeoutId);
  showStatus.timeoutId = window.setTimeout(() => {
    statusEl.textContent = "";
    statusEl.classList.remove("success");
  }, 1800);
}

// Wires popup controls after the DOM is ready.
async function init() {
  pinButton.addEventListener("click", pinCurrentPage);
  manualPinForm.addEventListener("submit", pinManualUrl);
  loadBrowserBookmarksButton.addEventListener("click", loadBrowserBookmarks);
  browserBookmarkSearch.addEventListener("input", renderBrowserBookmarks);
  searchInput.addEventListener("input", renderBookmarks);

  await Promise.all([loadCurrentTab(), loadBookmarks()]);
}

init();
