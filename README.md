# Printing

Choose a printable Diary, list or book layout, preview its physical sheets,
and export independently stapled A5 booklets with separate covers, fronts and
backs. Diary and Lists embed this same configuration panel; Breeze and Jungle
supply their own existing content.

Choose dates, days per page, writing rows and spacing, blank or prefilled
checkboxes, notes/checklist proportions, moon icons, cover stock and part count.
Added lined Notes pages and chapter alignment blanks are shown before export.
Opening settings does not render a PDF. Choose Preview when you want to inspect
the configured sheets.

Print at 100%, one side at a time. Reload the stack with its first sheet feeding
first for backs. Test your printer reload orientation with two sheets before a
whole booklet. Physical printer reload has not been verified by this project.

Development verification: TypeScript, the native app build and 27 booklet-plan
assertions pass. The native export fixture creates and reopens all nine PDFs
for three independent parts, with all fourteen December test dates and saved
habit names. These PDFs have been rendered and visually reviewed. No printer
job is submitted by the checks. Android runtime and device checks are reported
separately by the consuming apps.

`tests/export-headless.ts` runs the PDF export fixture without a window.
Build it with `ziran build tests/export-headless.ts --target native`, run the
result with display variables unset, then pass its printed directory to
`python3 tests/verify-exports.py DIRECTORY` to check actual PDF dates,
weekdays, habit names and A4 dimensions.

PDFs use the portable print provider. Export produces a directory containing
`part_1`, `part_2`, etc., each with `01_cover.pdf`, `02_body_fronts.pdf` and
`03_body_backs.pdf`. Cover color previews represent the selected paper; they do
not paint a colored background into the PDF. Book covers require a fresh paper
stock selection each time the panel is opened.
