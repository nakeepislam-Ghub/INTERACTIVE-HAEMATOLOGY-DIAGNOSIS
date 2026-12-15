<!-- claude-projects-attribution: {"github_login":"nakeepislam-Ghub"} -->
_Requested by **DR ISLAM ELNAKEEB** · [project thread](https://claude.ai/code/project/chan_016fKVVNDPvYgn2NfMtw5NVY?thread=cmsg_016fKVVNDPvYgn2NfMtw5NVY1stN44w7KxKvjN2TVaxCgy)_

## Summary
Phase A of the publication-safety plan (image audit found third-party material in the Original notes reader: 119 WHO criteria text screenshots, 3 images with Mosby/Elsevier or other publisher marks, many stock/textbook figures).
- Deletes the 26 `book/*-img*.json` picture packs (678 figures) from the public edition. Book text is unchanged.
- Reader shows "Figure on page N ... not shown in the public edition" placeholders; removes the "save pictures" buttons. If the picture files are copied back locally, images show again (private copy kept outside the repo).
- Credits: accurate wording on figures and gallery provenance, new "Rights and removal requests" section.
- sw.js cache bumped to `gh22-bkimg-private`.

## Not done / caveat
The pictures stay in the public git history until history is rewritten (separate decision). Chapter galleries and the 23 "Dr Abeer's original" figures are untouched (phase B).

## Test
Playwright against a local server: placeholders render, no save buttons, no console errors, credits section present.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01GYAQgJZC17Xee1Gu71wwQ9
