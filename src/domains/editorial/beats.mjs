import { keywordsOf, splitSentences } from "./editorial.mjs";

function roleForSection(section, index, total, explanationIndex) {
  if (section.role === "hook") return "hook";
  if (section.role === "conclusion") return "payoff";
  if (index === 0) return "hook";
  if (index === total - 1) return "payoff";
  return ["rule", "mechanism", "analogy", "proof"][explanationIndex % 4];
}

function emphasisWords(sentence) {
  return keywordsOf(sentence, 2).map((word) => word.toLowerCase());
}

function motionForRole(role) {
  if (role === "hook") return { motion_action: "snap_reveal", camera: "push_in", sfx: "whoosh" };
  if (role === "payoff") return { motion_action: "assemble_summary", camera: "hold", sfx: "hit" };
  if (role === "rule") return { motion_action: "highlight_rule", camera: "pan_right", sfx: "click" };
  if (role === "analogy") return { motion_action: "split_compare", camera: "orbit_slow", sfx: "pop" };
  if (role === "proof") return { motion_action: "animate_proof", camera: "zoom_in", sfx: "tick" };
  return { motion_action: "animate_mechanism", camera: "orbit_slow", sfx: "whoosh" };
}

// Converts each narration beat into a compact direction card used by storyboard/render QA.
export function buildBeatSheet({ project, script }) {
  const sections = script.sections || [];
  const beats = [];
  let explanationIndex = 0;
  let beatIndex = 0;
  let sceneIndex = 0;
  for (const section of sections) {
    const sentences = splitSentences(section.narration);
    const usable = sentences.length ? sentences : [section.narration || section.title || project.topic];
    const role = roleForSection(section, sceneIndex, sections.length, explanationIndex);
    if (section.role !== "hook" && section.role !== "conclusion") explanationIndex += 1;
    usable.forEach((sentence, sentenceIndex) => {
      const words = String(sentence).split(/\s+/).filter(Boolean).length;
      const motion = motionForRole(sentenceIndex === 0 ? role : "mechanism");
      let labels = keywordsOf(sentence, 3);
      if (!labels.length) labels = String(sentence).split(/\s+/).filter((w) => w.length >= 3).slice(0, 3);
      beats.push({
        beat_id: `beat_${String(++beatIndex).padStart(3, "0")}`,
        scene_id: `scene_${String(sceneIndex + 1).padStart(3, "0")}`,
        section_id: section.id,
        section_role: section.role || "explanation",
        role: sentenceIndex === 0 ? role : "mechanism",
        narration: sentence,
        on_screen_text: sentenceIndex === 0 ? (section.on_screen_text || section.title || project.topic) : labels.slice(0, 2).join(" · "),
        labels,
        emphasis_words: emphasisWords(sentence),
        visual_kind: section.role === "hook" ? "kinetic_title" : section.role === "conclusion" ? "summary_card" : "diagram_or_3d",
        motion_action: motion.motion_action,
        camera: motion.camera,
        sfx: motion.sfx,
        transition: sentenceIndex === 0 && sceneIndex > 0 ? (section.transition_in || "dissolve") : "cut",
        duration_seconds: Number(Math.max(1.4, words / 2.15).toFixed(2)),
        hold_frames: 12 + (sentenceIndex % 3) * 3,
      });
    });
    sceneIndex += 1;
  }
  return {
    schema_version: "1.0",
    project_id: project.project_id,
    topic: project.topic,
    language: project.language,
    style: project.visual_style || "tech_dark",
    target_duration_seconds: project.target_duration_seconds,
    estimated_total_seconds: Number(beats.reduce((sum, b) => sum + b.duration_seconds, 0).toFixed(2)),
    beats,
  };
}
