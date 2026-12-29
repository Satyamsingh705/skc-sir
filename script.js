document.addEventListener("DOMContentLoaded", () => {
  const cards = document.querySelectorAll(".subject-card");

  cards.forEach((card) => {
    card.addEventListener("click", () => {
      const subject = card.getAttribute("data-subject");
      if (!subject) return;
      window.location.href = `subject.html?subject=${encodeURIComponent(subject)}`;
    });
  });
});
