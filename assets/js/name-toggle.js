// Small arrow after the name on the home page: opens the Hindi spelling, which closes itself after 5 seconds.
(() => {
  const heading = document.querySelector(".post-header .post-title");
  const name = document.getElementById("native-name");
  if (!heading || !name) return;

  const arrow = document.createElement("button");
  arrow.type = "button";
  arrow.className = "name-toggle";
  arrow.setAttribute("aria-label", "Show my name in Hindi");
  arrow.setAttribute("aria-controls", name.id);
  arrow.innerHTML = '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
  heading.append(arrow);

  let timer;
  const open = (yes) => {
    clearTimeout(timer);
    name.classList.toggle("is-open", yes);
    arrow.setAttribute("aria-expanded", String(yes));
    if (yes) timer = setTimeout(() => open(false), 5000);
  };
  open(false);
  arrow.addEventListener("click", () => open(!name.classList.contains("is-open")));
})();
