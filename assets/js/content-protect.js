// Copy protection on every page: no selecting, copying, cutting, dragging out or right-click / long-press menu, the
// save, print, view-source and developer-tool shortcuts are off, and other websites cannot show these pages in a frame.
// Switched by `content_protection` in _config.yml; the matching styles are in _plugins/content_protect.rb.
// It only discourages: a website cannot stop screenshots, and the browser's own menus stay available.
(() => {
  // what a visitor types themselves (the search box) stays theirs to select, copy and paste
  const inField = (event) => {
    const target = event.composedPath()[0];
    return target instanceof Element && target.matches("input, textarea, [contenteditable='true']");
  };
  const block = (event) => {
    if (!inField(event)) event.preventDefault();
  };
  for (const type of ["copy", "cut", "contextmenu", "dragstart", "selectstart"]) window.addEventListener(type, block, true);

  window.addEventListener(
    "keydown",
    (event) => {
      // with Alt held (Mac shortcuts) the typed character changes, so go by the physical key then
      const key = event.altKey ? event.code.replace("Key", "").toLowerCase() : event.key.toLowerCase();
      const command = event.ctrlKey || event.metaKey;
      const saveSourcePrint = command && ["s", "u", "p"].includes(key);
      const developerTools = key === "f12" || (command && (event.shiftKey || event.altKey) && ["i", "j", "c", "k"].includes(key));
      const selectAll = command && key === "a" && !inField(event);
      if (saveSourcePrint || developerTools || selectAll) event.preventDefault();
    },
    true
  );

  // no showing this site inside another website's page
  if (window.self !== window.top) {
    let ownFrame = false;
    try {
      ownFrame = window.top.location.origin === window.location.origin;
    } catch {
      // reading a different website's address is refused: not our frame
    }
    if (!ownFrame) document.documentElement.style.display = "none";
  }

  // Email addresses used to copy themselves on click; they open the visitor's mail app instead.
  const email = (event) => {
    const link = event.target instanceof Element && event.target.closest(".al-email-protect");
    if (!link || (event.type === "keydown" && event.key !== " ")) return;
    event.preventDefault();
    event.stopPropagation();
    window.location.href = `mailto:${link.dataset.eu}@${link.dataset.ed}`;
  };
  window.addEventListener("click", email, true);
  window.addEventListener("keydown", email, true);
})();
