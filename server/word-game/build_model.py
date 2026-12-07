"""Generate this puzzle's single-target fastText projection (Python 3 + NumPy).
Source: CLARIN-PL fastText-kgr10, kgr10.plain.skipgram.dim100.neg10.bin.
Usage: python build_model.py /path/to/model.bin
"""
import gzip
import mmap
import re
import struct
import sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
TARGET = "gwiazdka"
LIMIT = 240000
VALID = re.compile(r"[a-ząćęłńóśźż]+(?:-[a-ząćęłńóśźż]+)*")
BUCKETS = 2000000

def grams(word):
    wrapped = "<" + word + ">"
    for start in range(len(wrapped)):
        h = 2166136261
        for end in range(start, min(start + 6, len(wrapped))):
            for b in wrapped[end].encode():
                h = ((h ^ (b if b < 128 else b - 256)) * 16777619) & 0xffffffff
            if end - start >= 2:
                yield h % BUCKETS

def write(name, data):
    (HERE / name).write_bytes(gzip.compress(data, compresslevel=9, mtime=0))

with open(sys.argv[1], "rb") as f:
    data = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
    args = struct.unpack_from("<12id", data, 8)
    assert args[0] == 100 and args[8:11] == (BUCKETS, 3, 6)
    count, words, labels, _, prune = struct.unpack_from("<iiiqq", data, 64)
    assert words == count and labels == 0 and prune == -1
    pos = 92
    vocab = {}
    for idx in range(words):
        end = data.find(b"\0", pos)
        word = data[pos:end].decode("utf-8", "replace")
        if (len(vocab) < LIMIT and VALID.fullmatch(word)) or word == TARGET:
            vocab[word] = idx
        pos = end + 10
    assert data[pos] == 0
    rows, dim = struct.unpack_from("<qq", data, pos + 1)
    assert (rows, dim) == (words + BUCKETS, 100)
    matrix = np.ndarray((rows, dim), dtype="<f4", buffer=data, offset=pos+17)
    target_parts = [vocab[TARGET]] + [words + i for i in grams(TARGET)]
    target = matrix[target_parts].mean(axis=0)
    target /= np.linalg.norm(target)
    # A dot product with a fixed target commutes with fastText's averaging.
    # Retain this scalar per subword instead of deploying a multi-GB matrix.
    sub = matrix[words:] @ target
    scale = float(max(abs(sub.max()), abs(sub.min())) / 32767)
    sub = np.rint(sub / scale).astype("<i2")
    write("subwords.i16.gz", sub.tobytes())
    ref = []
    for word, idx in vocab.items():
        if word == TARGET:
            continue
        parts = list(grams(word))
        dot = (float(matrix[idx] @ target) + int(sub[parts].sum()) * scale) / (1 + len(parts))
        ref.append((dot, word))
    ref.sort(key=lambda x: (-x[0], x[1]))
    write("reference.tsv.gz", ("\n".join(f"{word}\t{dot:.9g}" for dot, word in ref)).encode())
    (HERE/"scale.json").write_text(str(scale)+"\n")
    print("Reference words:",len(ref),flush=True)
    for n,(s,w) in enumerate(ref):
        if n<12 or w in {"kokarda","wstęga","tasiemka","samochód","komputer","szarfa","ozdoba","prezent","fizyka"}: print(n+2,w,round(s,3))
