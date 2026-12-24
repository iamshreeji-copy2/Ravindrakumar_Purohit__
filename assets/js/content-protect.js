// Copy protection on every page: text can be selected, but not copied, cut, dragged out or printed, and the
// right-click / long-press menu (with "Open image in new tab") is off. Switched by `content_protection` in _config.yml.
// It only discourages: a website cannot stop screenshots, and page source and developer tools stay available.
(() => {
  // what a visitor types themselves (the search box) stays theirs to copy and paste
  const inField = (event) => {
    const target = event.composedPath()[0];
    return target instanceof Element && target.matches("input, textarea, [contenteditable='true']");
  };
  const block = (event) => {
    if (!inField(event)) event.preventDefault();
  };
  for (const type of ["copy", "cut", "contextmenu", "dragstart"]) window.addEventListener(type, block, true);

  // save page, view source, print
  window.addEventListener(
    "keydown",
    (event) => {
      if ((event.ctrlKey || event.metaKey) && ["s", "u", "p"].includes(event.key.toLowerCase())) event.preventDefault();
    },
    true
  );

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

  const style = document.createElement("style");
  style.textContent = `
    img, video, canvas { -webkit-user-drag: none; -webkit-touch-callout: none; }
    a { -webkit-touch-callout: none; }
    pre button.copy, button.copy { display: none !important; }
    @media print { body { display: none !important; } }
  `;
  document.head.append(style);
})();
