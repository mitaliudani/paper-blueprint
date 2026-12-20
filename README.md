# Paper Blueprint

A small, independent open-source tool for teachers and teacher trainees to check exam blueprints before writing question papers. It is separate from Inquiry Loom.

## Run offline

Download [index.html](index.html) using GitHub's download control and open the downloaded file in a browser. No installation, account, API, server or student records are needed. The sample starts with 11 questions worth 50 marks.

1. Enter the target marks.
2. Add or remove groups of questions; enter topic, count, marks per question and cognitive level.
3. Review topic coverage and cognitive-level percentages, and address any total-mark mismatch.
4. Export a CSV for spreadsheet review or print the plan. Save exports before closing the page.

## Design and limits

Marks are calculated as question count × marks per question. Coverage is measured by marks, not count. Only positive whole numbers are accepted. The cognitive categories are broad planning labels; they do not measure actual difficulty or establish curriculum compliance. The included sample is illustrative, not an official examination blueprint. All calculations stay in the browser; the app does not persist or transmit data.

## Contributing

Feedback and focused pull requests are welcome. Useful areas include accessible keyboard navigation, Hindi translation, a per-topic target column, and compatibility testing on mobile browsers. Describe the problem, reproduction steps and expected outcome. Use fictitious test fixtures, not student records or private examination material. The app contains simple arithmetic and invalid-input self-checks; report any failures with your browser and version.

MIT license. Early-stage independent project; no school affiliation or endorsement is claimed.
