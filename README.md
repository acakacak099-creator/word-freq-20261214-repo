# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/acakacak099-creator/word-freq-20261214-repo/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/acakacak099-creator/word-freq-20261214-repo/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

`main.ts` (Node 22, standard library only) reads the one file in `/input`
(`MAKEFUN_INPUT_DIR` override) and writes the ten most frequent lowercase
words with their counts to `/output/<id>.out` (`MAKEFUN_OUTPUT_DIR`
override), count descending, ties in ascending byte order.

One pass over the raw bytes feeds a custom open-addressing hash table.
A base-27 code of the first 11 letters is an exact identity for words up
to 11 letters, so short words never need a byte comparison; longer words
are verified byte for byte, so hash collisions cannot merge distinct
words. The top ten are selected in a single allocation-free scan.
