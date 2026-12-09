import type {MatchableListing} from "../../../shared/types/Matching";


export function imageInput(item:MatchableListing):string|undefined {
  return item.imageUrl?.trim() || undefined;
}
