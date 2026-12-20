window.typesetMusic = function (root) {
  for (let score of root.querySelectorAll(".abc")) {
    const text = score.textContent;
    if (!window.ABCJS) continue;
    try {
      window.ABCJS.renderAbc(score, text, {
        responsive: "resize",
        staffwidth: 660,
        paddingright: 0,
        paddingleft: 0,
      });
    } catch {
      score.textContent = text;
    }
  }
};
window.typesetMusic(document);
