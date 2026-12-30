import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function resolveMusicTrack(rootDir, requested = undefined) {
  const index = JSON.parse(readFileSync(join(rootDir, "templates/music/index.json"), "utf8"));
  const pick = requested || process.env.VIDEO_MUSIC || index.default;
  const track = index.tracks.find((t) => t.id === pick || t.file === pick);
  if (!track) throw new Error(`Música "${pick}" não encontrada em templates/music/index.json`);
  const path = join(rootDir, "templates/music", track.file);
  if (!existsSync(path)) throw new Error(`Arquivo de música ausente: ${path}`);
  return {
    ...track,
    path,
    license: index.license,
    license_url: index.license_url,
    source_url: index.source_url,
  };
}
