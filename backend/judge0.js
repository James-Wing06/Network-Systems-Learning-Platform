"use strict";

const LANGUAGE_IDS = {
  python: 71,
  python3: 71,
  javascript: 63,
  bash: 46,
  shell: 46,
  go: 60,
};

function getLanguageId(language) {
  const name = String(language.name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  return Object.hasOwn(LANGUAGE_IDS, name) ? LANGUAGE_IDS[name] : undefined;
}

async function evaluate({ source, language, cases }) {
  const baseUrl = process.env.JUDGE0_URL?.replace(/\/+$/, "");

  if (!baseUrl) {
    throw new Error("JUDGE0_URL is not configured.");
  }

  const languageId = getLanguageId(language);

  if (!languageId) {
    throw new Error(`Unsupported Judge0 language: ${language.name}`);
  }

  if (!cases.length) {
    throw new Error("No test cases available.");
  }

  let passedTests = 0;
  let executionTime = 0;
  let firstFailure = "";

  for (const testCase of cases) {
    const response = await fetch(
      `${baseUrl}/submissions?base64_encoded=false&wait=true`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source_code: source,
          language_id: languageId,
          stdin: String(testCase.input_data ?? ""),
          expected_output: String(testCase.expected_out ?? ""),
          cpu_time_limit: 2,
          wall_time_limit: 5,
          memory_limit: 128000,
          enable_network: false,
        }),
        signal: AbortSignal.timeout(30000),
      },
    );

    if (!response.ok) {
      throw new Error(`Judge0 HTTP error: ${response.status}`);
    }

    const result = await response.json();
    const statusId = result.status?.id;

    if (!Number.isInteger(statusId) || statusId < 3 || statusId >= 13) {
      throw new Error("Judge0 did not return a valid grading result.");
    }

    if (statusId === 3) {
      passedTests++;
    } else if (!firstFailure) {
      firstFailure = result.status.description || "Test failed";
    }

    const time = Number(result.time);

    if (Number.isFinite(time)) {
      executionTime += time;
    }
  }

  const totalTests = cases.length;
  const score = Math.round((passedTests / totalTests) * 100);
  const passed = passedTests === totalTests;

  return {
    status: passed ? "Passed" : "Failed",
    passedTests,
    totalTests,
    score,
    executionTime: Number(executionTime.toFixed(3)),
    feedback: passed
      ? "All test cases passed!"
      : `${passedTests}/${totalTests} tests passed. ${firstFailure}.`,
  };
}

module.exports = { evaluate };
