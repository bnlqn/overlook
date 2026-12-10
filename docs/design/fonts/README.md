# Fonts for the design specimen

Geist and Geist Mono, both variable in weight from 100 to 900, subset to Latin,
Latin Extended and Cyrillic, which cover every language the page speaks but
Japanese, Korean and Chinese. Those three take the system's own sans
(`tokens.css`). The six files come to 112 KB, against 352 KB for Inter today.

The files come from Fontsource's packages `@fontsource-variable/geist` 5.3.0 and
`@fontsource-variable/geist-mono` 5.3.0, of July 2026, which repackage the Geist
Project's releases. They are here for `specimen.html`; they move to `web/fonts/`
when the page takes up the design language, in place of Inter. They are there
now, and a Go test in `web/` keeps the two sets the same. The licence is
the SIL Open Font License 1.1, in `LICENSE.txt`.
