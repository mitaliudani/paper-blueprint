# Privacy, standards and DPG readiness

Last reviewed: 2026-12-21. This is a preliminary maintainer assessment, not a legal opinion, compliance certification, accessibility audit or Digital Public Goods Alliance recognition.

## Privacy and data handling

Paper Blueprint and ExamLens are static HTML applications designed to calculate in the browser. The reviewed `index.html` and `audit.html` use inline JavaScript and CSS, with no observed application code for analytics, account registration, cookies, localStorage, sessionStorage, fetch, XMLHttpRequest or sending entered data to a server. The deployed site is hosted by GitHub Pages; hosting and browser software may independently process connection metadata or preserve browser state. Offline copies of the HTML can be opened without visiting the hosted page.

The planner accepts topic labels, question counts, marks and cognitive levels. ExamLens accepts question numbers, answer choices and marking rules. Do not enter identifying student information, confidential exam material or other sensitive data. Examples are fictional. Values remain in the open page; CSV export creates a local file on demand. Users control storage, sharing and deletion of their exports. Closing or reloading normally loses the current unsaved input; browser recovery features may behave differently. Feedback links leave the application and are subject to GitHub’s own policies.

## Standards and safety evidence

- MIT-licensed source code and ownership are documented in `LICENSE`; usage and limitations are in `README.md`.
- HTML declares UTF-8, English language and responsive viewport; native inputs, labels, buttons and tables are used. The code includes live status and error announcements and accessible names for dynamic planner controls.
- CSV export uses standard comma-separated rows and quotes embedded values. The planner prefixes formula-like text before CSV export to reduce spreadsheet formula injection. ExamLens validates answer choices and positive unique question numbers before calculating or exporting. Results are rendered using text content rather than untrusted HTML.
- The applications do not issue official grades or certify exam quality. Review official marking rules and verify calculations independently.
- Community conduct and responsible reporting are documented in `CODE_OF_CONDUCT.md`.

## Checks performed

Source inspection covered the two application HTML files, including input validation, score calculations, rendering and export logic. On the hosted ExamLens page, built-in calculation checks reported success. With the five fictional sample questions, 1 mark per correct response, 0 penalty and full marks for withdrawn questions, original score was 2.00, revised score 3.00, difference +1.00. This was a smoke test, not an exhaustive regression test.

## Remaining review

- Independent privacy/legal review for intended use jurisdictions (no blanket claim of compliance).
- Independent keyboard and narrow-screen testing; see issue #3.
- Repeatable score and CSV regression tests; see issue #2.
- Broader HTML validation, accessibility checks and cross-browser evaluation.
- Formal DPG nomination and external review, if appropriate. The DPG Alliance eligibility questionnaire indicated that nomination may proceed, not that recognition has been awarded.

For non-sensitive bugs use the repository issues. Never post confidential examination data or personal information in public reports.
