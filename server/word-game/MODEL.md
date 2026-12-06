# Polish word associations, December 13

The server data is derived from the CLARIN-PL KGR10 plain-text Polish
fastText skip-gram model (100 dimensions, negatives 10).
Source: https://huggingface.co/clarin-pl/fastText-kgr10/blob/main/kgr10.plain.skipgram.dim100.neg10.bin
Resource: Piasecki, Janz, Kaszewski and Czachor (2017), Word Embeddings for Polish,
CLARIN-PL, https://hdl.handle.net/11321/442 (GPL-3.0; see COPYING).

Run build_model.py on that binary to reproduce the included data. Single-target
projection preserves the dot product between the target unit vector and the
mean fastText features, up to 16-bit quantization. Reference entries are the
first 240,000 lowercase lexical tokens in corpus frequency order. The target
is reserved at position 1. Reference words include their trained lexical
vector. Other words are composed from trained character n-grams, inserted
against the same reference scores and can share positions. Rare words and
multiple senses can yield surprising ranks.
