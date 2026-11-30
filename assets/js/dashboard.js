/* global CodeDash_API */
// biome-ignore lint/suspicious/noRedundantUseStrict: Preserve strict mode for classic browser scripts.
"use strict";

(async () => {
  const total = document.getElementById("total-challenges");
  const categoriesCount = document.getElementById("total-categories");
  const categoryContainer = document.getElementById("dashboard-categories");
  const difficultyContainer = document.getElementById("difficulty-breakdown");
  const suggestions = document.getElementById("suggested-challenges");

  const title = document.getElementById("dashboard-title");
  const completed = document.getElementById("completed-challenges");
  const score = document.getElementById("user-score");
  const history = document.getElementById("recent-submissions");

  if (
    !total ||
    !categoriesCount ||
    !categoryContainer ||
    !difficultyContainer ||
    !suggestions ||
    !title ||
    !completed ||
    !score ||
    !history
  ) {
    return;
  }

  function addElement(parent, tag, value, className = "") {
    const element = document.createElement(tag);
    element.textContent = String(value);

    if (className) {
      element.className = className;
    }

    parent.append(element);
    return element;
  }

  // Load available challenges from the database.
  async function loadChallenges() {
    try {
      const response = await CodeDash_API.getQuestions();
      const data = response.questions;

      const categories = [
        ...new Set(data.map((q) => q.category)),
      ];

      total.textContent = String(data.length);
      categoriesCount.textContent = String(categories.length);

      const descriptions = {
        "Network Layering & Addressing":
          "IP addresses, subnets, and network fundamentals",
        "Troubleshooting & Diagnosis":
          "Find problems and reason through failures",
        "Protocol Parsing & Data Processing":
          "Interpret logs, protocols, and network data",
      };

      categoryContainer.replaceChildren();
      difficultyContainer.replaceChildren();
      suggestions.replaceChildren();

      // Display category cards.
      categories.forEach((name, index) => {
        const card = document.createElement("article");
        card.className = "dashboard-category";

        addElement(
          card,
          "span",
          String(index + 1).padStart(2, "0"),
          "category-number",
        );

        addElement(card, "h3", name);

        addElement(
          card,
          "p",
          descriptions[name] || "Practice networking challenges",
        );

        const amount = data.filter(
          (q) => q.category === name,
        ).length;

        addElement(
          card,
          "span",
          `${amount} challenge(s)`,
          "dashboard-category-count",
        );

        const link = addElement(
          card,
          "a",
          "Browse challenges",
          "text-link",
        );

        link.href = "questions.html";

        categoryContainer.append(card);
      });

      // Display difficulty distribution.
      for (const difficulty of ["Easy", "Medium", "Hard"]) {
        const amount = data.filter(
          (q) => q.difficulty === difficulty,
        ).length;

        const row = document.createElement("div");
        row.className = "difficulty-row";

        addElement(row, "span", difficulty);

        const track = document.createElement("div");
        track.className = "difficulty-track";

        const bar = document.createElement("div");
        bar.className = "difficulty-bar";

        const percentage = data.length
          ? (amount / data.length) * 100
          : 0;

        bar.style.width = `${percentage}%`;

        track.append(bar);
        row.append(track);

        addElement(row, "strong", amount);

        difficultyContainer.append(row);
      }

      // Suggest three available challenges.
      data.slice(0, 3).forEach((q) => {
        const link = document.createElement("a");
        link.className = "dashboard-suggestion";
        link.href = `question.html?id=${encodeURIComponent(q.id)}`;

        addElement(link, "strong", q.title);
        addElement(link, "span", q.difficulty);

        suggestions.append(link);
      });

      if (!data.length) {
        categoryContainer.textContent =
          "No categories available.";

        suggestions.textContent =
          "No challenges available.";
      }
    } catch (error) {
      categoryContainer.textContent = error.message;

      difficultyContainer.textContent =
        "Unable to load difficulty breakdown.";

      suggestions.textContent =
        "Unable to load challenges.";
    }
  }

  // Load authenticated user information and progress.
  async function loadProgress() {
    try {
      const account = await CodeDash_API.getCurrentUser();

      title.textContent = `Welcome, ${account.user.username}`;

      const response = await CodeDash_API.getSubmissions();
      const submissions = response.submissions;

      const passed = submissions.filter(
        (item) => item.status === "passed",
      );

      // Count each completed question only once.
      const completedQuestions = new Set(
        passed.map((item) => item.question_id),
      );

      completed.textContent = String(completedQuestions.size);

      // Keep the highest passing score for each question.
      const bestScores = new Map();

      passed.forEach((item) => {
        const points = Number(item.score) || 0;
        const previous = bestScores.get(item.question_id) || 0;

        bestScores.set(
          item.question_id,
          Math.max(previous, points),
        );
      });

      const totalScore = [...bestScores.values()].reduce(
        (sum, points) => sum + points,
        0,
      );

      score.textContent = String(totalScore);

      history.replaceChildren();

      if (!submissions.length) {
        addElement(history, "p", "No submissions yet.");
        return;
      }

      // Display the five most recent submissions.
      submissions.slice(0, 5).forEach((item) => {
        const row = document.createElement("article");
        row.className = "dashboard-suggestion";

        const details = document.createElement("div");

        const link = addElement(
          details,
          "a",
          item.question_title,
          "text-link",
        );

        link.href =
          `question.html?id=${encodeURIComponent(item.question_id)}`;

        addElement(details, "p", `Status: ${item.status}`);

        row.append(details);

        addElement(
          row,
          "span",
          item.score == null
            ? "Not graded"
            : `Score: ${item.score}`,
        );

        history.append(row);
      });
    } catch (error) {
      completed.textContent = "—";
      score.textContent = "—";

      history.replaceChildren();

      if (error.status === 401) {
        addElement(
          history,
          "p",
          "Log in to view your progress and submission history.",
        );

        const link = addElement(
          history,
          "a",
          "Log in",
          "text-link",
        );

        link.href = "login.html";
      } else {
        addElement(history, "p", error.message);
      }
    }
  }

  await Promise.all([
    loadChallenges(),
    loadProgress(),
  ]);
})();