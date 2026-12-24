// Down arrow under the verse on the home page: shows it in Hindi, and turns it back to English after 10 seconds.
(() => {
  const verse = document.querySelector("blockquote.verse");
  if (!verse) return;
  const box = verse.querySelector(".versions");
  const english = box.querySelector('[data-verse="en"]');
  const hindi = box.querySelector('[data-verse="hi"]');
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  const arrow = document.createElement("button");
  arrow.type = "button";
  arrow.className = "verse-toggle";
  arrow.setAttribute("aria-label", "Show the verse in Hindi");
  arrow.setAttribute("aria-pressed", "false");
  arrow.innerHTML = '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
  verse.append(arrow);

  let timer;
  const showHindi = (yes) => {
    clearTimeout(timer);
    const from = box.offsetHeight;
    english.hidden = yes;
    hindi.hidden = !yes;
    // the new text fades in while the space it needs grows or shrinks
    (yes ? hindi : english).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-in" });
    if (!calm.matches) box.animate([{ height: `${from}px` }, { height: `${box.offsetHeight}px` }], { duration: 600, easing: "ease-in-out" });
    arrow.setAttribute("aria-pressed", String(yes));
    if (yes) timer = setTimeout(() => showHindi(false), 10000);
  };
  arrow.addEventListener("click", () => showHindi(hindi.hidden));
})();
