(() => {
  const footer = document.querySelector(".footer-stage");

  if (!footer) return;

  const existing = footer.querySelector(".footer-static-bg");

  if (existing) existing.remove();

  const background = document.createElement("div");

  background.className = "footer-static-bg";

  Object.assign(background.style, {
    position: "absolute",
    inset: "0",
    zIndex: "0",
    pointerEvents: "none",
    backgroundImage: "url('footer-wave-bg.png')",
    backgroundPosition: "center center",
    backgroundSize: "cover",
    backgroundRepeat: "no-repeat"
  });

  footer.prepend(background);
})();
