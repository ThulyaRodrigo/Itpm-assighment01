SwiftTranslator – Playwright Test Automation Suite

This repository contains an automated testing solution for the SwiftTranslator Singlish-to-Sinhala web application, developed using Playwright.
The suite is designed to verify translation accuracy, system robustness, and UI behavior.

Overview of the Test Suite

The automation suite validates the application through:

24 Positive Functional Test Cases

10 Negative Functional Test Cases

1 User Interface (UI) Test Case

These tests ensure correct translations, error handling, and real-time UI updates.

System Requirements

Before executing the test suite, make sure the following are installed on your system:

Node.js (version 16 or later)

npm (bundled with Node.js)

Setup Instructions
1. Obtain the Project Files

If the project is provided as a ZIP file, extract it to your preferred location.
For Git-based projects:

git clone <repository-url>
cd <project-folder>

2. Install Project Dependencies

From the root directory, run:

npm install

3. Install Playwright Browser (Chromium)
npx playwright install chromium

Directory Layout
.
├── swift-translator-tests.spec.js   # Core test scenarios
├── playwright.config.js             # Playwright configuration
├── package.json                     # Dependency definitions
└── README.md                        # Project documentation

Executing the Tests
Run the Complete Test Suite
npm test

Excel-Based Result Auto Update

After test execution, the Excel file
test-data/singlish_to_sinhala_testcases.xlsx is automatically updated with:

Actual Output – extracted directly from the UI

Status – marked as Pass or Fail

Pass Criteria:
A test is marked Pass only when the Actual Output exactly matches the Expected Output (after trimming whitespace).

⚠️ Windows Users:
Ensure the Excel file is closed before running tests, otherwise an
EBUSY: resource busy or locked error may occur.

Alternative Execution Modes
Headed Mode (Visible Browser)
npm run test:headed

UI Mode (Interactive Playwright UI)
npm run test:ui

Debug Mode
npm run test:debug

Running Individual Test Cases

To execute a specific test case using its Test Case ID:

npx playwright test --grep "Pos_Fun_001"


To target a specific test file:

npx playwright test swift-translator-tests.spec.js --grep "Pos_Fun_001"

Viewing Test Reports

Once execution is complete, open the HTML report using:

npm run report

Test Scope and Coverage
Positive Functional Scenarios (24)

These tests validate correct translation behavior across:

Simple, compound, and complex sentence patterns

Question and command structures

Past, present, and future tense usage

Negative sentence constructions

Common greetings and conversational phrases

Mixed English–Singlish expressions

Special symbols, punctuation, and formatting

Numeric values and currency formats

Negative Functional Scenarios (10)

The suite also evaluates system stability by testing:

Inputs without proper spacing

Excessive whitespace

Line breaks and formatting issues

Informal slang and abbreviations

Typographical mistakes

Technical and mixed-language inputs

UI Validation (1 Scenario)

Confirms real-time translation updates

Ensures output changes dynamically while typing

Test Case Data Format

Each test record includes:

Test Case ID – Unique identifier (e.g., Pos_Fun_001)

Test Name – Brief description

Input Text – Singlish sentence

Expected Output – Sinhala translation

Category – Usage domain

Grammar Focus – Sentence structure

Input Length – Short / Medium / Long

Configuration Details

Execution settings can be adjusted via playwright.config.js:

Global timeout: 60 seconds

Expect timeout: 10 seconds

Retries: 0

Workers: 1 (sequential execution)

Common Issues & Solutions
Test Failures

Verify internet connectivity

Check if application UI selectors have changed

Increase timeout values if needed

Dependency Errors
node --version
npm cache clean --force
npm install

Browser Installation Issues
npx playwright install --force chromium

Test Artifacts & Outputs

All execution artifacts are stored under test-results/:

HTML report

JSON result files

Screenshots and videos (captured only on failure)

The Excel test case file is also updated with final results.

Additional Notes

Tests execute sequentially to prevent conflicts

A 2-second delay is applied between test cases

Media artifacts are generated only when tests fail

Base URL is centrally managed via Playwright configuration

Academic Declaration

This automation suite was developed strictly for educational purposes as part of the
IT3040 – IT Project Management (ITPM) module.