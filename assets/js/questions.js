/* global CodeDash_API */
// biome-ignore lint/suspicious/noRedundantUseStrict: Preserve strict mode for classic browser scripts.
"use strict";

const list = document.querySelector("#question-list");
const categoryFilter = document.querySelector("#category-filter");
const difficultyFilter = document.querySelector("#difficulty-filter");
const searchInput = document.querySelector("#search");
const count = document.querySelector("#result-count");

let questions = [];

// Filter and display available questions.
function render() {
  const term = searchInput.value.trim().toLowerCase();

  const filtered = questions.filter(
    (q) =>
      (categoryFilter.value === "all" ||
        q.category === categoryFilter.value) &&
      (difficultyFilter.value === "all" ||
        q.difficulty === difficultyFilter.value) &&
      (!term ||
        `${q.title} ${q.description}`.toLowerCase().includes(term)),
  );

  list.replaceChildren();
  count.textContent = `${filtered.length} question(s) found`;

  filtered.forEach((q) => {
    const card = document.createElement("article");
    card.className = "card";

    const title = document.createElement("h3");
    title.textContent = q.title;

    const badge = document.createElement("span");
    badge.className = "pill";
    badge.textContent = q.difficulty;

    const category = document.createElement("p");
    category.textContent = q.category;

    const link = document.createElement("a");
    link.className = "btn primary";
    link.href = `question.html?id=${encodeURIComponent(q.id)}`;
    link.textContent = "Open ticket";

    card.append(title, badge, category, link);
    list.append(card);
  });
}

// Retrieve questions from the backend.
async function loadQuestions() {
  count.textContent = "Loading questions...";

  try {
    const data = await CodeDash_API.getQuestions();

    questions = data.questions;

    // Populate the category filter using database categories.
    const categories = [...new Set(questions.map((q) => q.category))];

    categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categoryFilter.append(option);
    });

    [categoryFilter, difficultyFilter, searchInput].forEach((el) => {
      el.addEventListener("input", render);
    });

    render();
  } catch (error) {
    list.replaceChildren();
    count.textContent = `Unable to load questions: ${error.message}`;
  }
}

if (list && categoryFilter && difficultyFilter && searchInput && count) {
  loadQuestions();
}