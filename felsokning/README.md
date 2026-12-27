# Elektrisk felsökning

A Swedish presentation on how to find an electrical fault on board, for two lessons (Monday and Wednesday, 28 and 30 December 2026), with seven extra examples. Live at `https://nj22az.github.io/felsokning/`.

| File | What it is |
| --- | --- |
| `index.html` | The whole presentation in one file: text, pictures, circuit drawings and reveal.js. It makes no outside requests and also works offline. |
| `Checklista.pdf` | The two-page checklist the class keeps. The two checklist pages in the presentation link to it. |
| `kort.webp`, `delning.jpg` | Picture on the homepage card, and the picture shown when the link is shared. |

Every page has its own address, for example `/felsokning/#/m6` (Monday, page 6) or `/felsokning/#/o2` (Wednesday, page 2). Right arrow is the next step, left arrow goes back, and Shift + right arrow goes to the next page. The moving drawings can be turned off under **Innehåll**; they are also still for visitors who ask for reduced motion.

## Changing it

`index.html` is a built file, so do not edit it by hand. The owner keeps the source (`Kallkod.zip`) with the teacher's guide. Run `node build.mjs` there and copy `webb/index.html` to this folder. The texts are in `data.js`.

The teacher's guide has the talking notes and is not in this repository, because the repository is public.

## Rules the owner set for the content

- It explains how to do fault finding. It is not an exam: no quiz, no score, and the answer is always one click away.
- No films. Drawings that move inside the page are fine.
- Swedish according to SAOL, with plain words.

## Credits

See [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). The full MIT text is at the top of `index.html`.
