# Contributing to Paper Blueprint

Paper Blueprint is a free, offline exam-planning tool for teachers. Try the [live app](https://mitaliudani.github.io/paper-blueprint/) first. Teachers, translators, accessibility testers and developers are welcome.

## How to help

1. Check existing issues before starting. Open an issue to describe a reproducible problem or propose a useful improvement.
2. Fork the repository, create a branch and edit the relevant files. Open index.html locally; no server or account is needed.
3. Test your change using synthetic, non-identifying examples. Open a pull request explaining the problem, the fix and the tests performed.
4. Respond to review comments. Changes are merged on merit, not simply because a PR was opened.

## Useful areas for contributions

- Hindi localization: translate labels, validation errors and help text; make bilingual exports understandable.
- Accessibility: check keyboard-only navigation, focus indicators, input labels and screen-reader announcements for changing totals.
- Topic targets: propose a clear way to set intended marks per topic and compare against actual marks.
- Exam review: design an optional answer-key comparison view with explicit treatment of disputed, withdrawn and unanswered questions. Do not imply official grading or predict accepted objections.
- Offline usability: test with network disabled, narrow screens and browser print preview.
- CSV compatibility: test Hindi text, quotes, commas and formula-like text without weakening escaping or spreadsheet safety.

## Regression checklist

- Load the bundled example: total should be 50 marks across 11 questions.
- Change a question count and verify that marks equal count multiplied by marks per question.
- Verify that blank, negative, decimal and zero counts/marks cannot silently produce a valid plan.
- Add/remove a row and verify the totals and coverage change correctly.
- Export fictional Hindi and English topics, including commas and quotes. Check the file in a spreadsheet app and verify formula-like input is escaped.
- Check keyboard access, mobile layout and print preview. Report which browser and version were actually tested.

## Review and privacy

Keep changes focused and explain trade-offs. Do not submit student data, actual private exam papers, credentials or third-party copyrighted material. Avoid unrelated formatting-only or duplicate changes. Contributions must be compatible with the MIT license.

We welcome honest testing feedback even when it does not result in a code contribution. The project is independent and does not claim affiliation with any school or examination authority.
