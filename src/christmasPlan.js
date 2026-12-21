function normalize(value) {
  return String(value || "").toLowerCase().replace(/ł/g,"l")
    .normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

function recording(song) {
  return normalize(song.artist) + "|" + normalize(song.title.replace(/\s*\([^)]*\)\s*$/, ""));
}

export function christmasPlan(pool, rows) {
  const videos = new Map(), songs = new Map();
  function index(map, key, item) {
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(item);
  }
  function remember(song) {
    index(videos, song.videoId, song);
    if (song.artist && song.title) index(songs, recording(song), song);
  }
  pool.forEach(remember);
  const add = [], tag = new Set(), conflicts = [];
  for (const row of rows) {
    const matches = new Set([...(videos.get(row.videoId) || []), ...(songs.get(recording(row)) || [])]);
    if (matches.size > 1) {
      conflicts.push(row.title);
      continue;
    }
    const [existing] = matches;
    if (existing) {
      if (existing.id && !(existing.categories || []).some(c => normalize(c) === "swiateczne")) tag.add(existing.id);
    } else {
      add.push(row);
      remember(row);
    }
  }
  return {add, tag: [...tag], conflicts};
}
