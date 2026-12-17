# Changelog

## Unreleased

- Show a small page drawing on every layout, days-per-page, notes split and
  booklet choice, with notes and checkboxes side by side, and allow 1 to 4
  days per page.

- View exported PDF pages inside the print modal with page navigation and Close,
  releasing the document when the viewer or print session closes.

- Read ISO dates without a regular expression, so opening Print no longer
  crashes on Android.

- Open print configuration without rendering a PDF preview; render it only when Preview is selected.

- Convert calendar dates to day ordinals before looking up weekday labels.

- Typeset each cover title, part label and date range on its own line.
- Use shared checklist wrapping and report text overflow without truncation.

- Export and open PDF passes through the portable print provider, including
  independent part directories. Preview colored cover stock without printing
  background ink, and confirm book cover stock on each visit.
- Stack date and row fields on narrow screens and use a reactive standalone view.
- Shared Diary, Lists, Habits and book print settings with native sheet preview.
- Independent A5 booklet parts with cover, fronts and backs PDF export.
