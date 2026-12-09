import type {MatchableListing} from "../../../shared/types/Matching";

export function textInput(item:MatchableListing):string {
  return [item.title?.trim(),item.description?.trim()].filter(Boolean).join(". ");
}
