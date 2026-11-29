import type {MatchableListing} from "../../../shared/types/Matching";
// The Python worker creates one CLIP text vector from this input.
export function textInput(item:MatchableListing):string {
  return [item.title?.trim(),item.description?.trim()].filter(Boolean).join(". ");
}
