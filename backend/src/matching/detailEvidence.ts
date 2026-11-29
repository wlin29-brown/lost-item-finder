import type {MatchableListing} from "../../../shared/types/Matching";

export type DetailField = "brand" | "size" | "initials" | "connector" | `${string}.color` | "mark.motif" | "mark.presence";
export interface DetailValue {value:string; evidence:string}
export type DetailFacts = Partial<Record<DetailField,DetailValue[]>>;
export interface DetailConflict {field:DetailField;left:DetailValue;right:DetailValue}
export interface DetailComparison {compared:number;conflicts:DetailConflict[]}

// Deliberately bounded English extraction. Unknown/ambiguous facts never become
// negative evidence. This does not infer attributes from image embeddings.
const colors:Record<string,string>={black:"black",white:"white",red:"red",blue:"blue",navy:"blue",green:"green",yellow:"yellow",orange:"orange",purple:"purple",violet:"purple",pink:"pink",brown:"brown",tan:"brown",gray:"gray",grey:"gray",silver:"silver",gold:"gold",golden:"gold",beige:"beige",teal:"teal",turquoise:"teal"};
const anchors:Record<string,string>={
  backpack:"body",rucksack:"body",bag:"body",bottle:"body",flask:"body",headphones:"body",earphones:"body",earbuds:"body",airpods:"body",buds:"body",charger:"body",adapter:"body",umbrella:"body",wallet:"body",notebook:"body",mug:"body",cup:"body",watch:"body",wristwatch:"body",keys:"body",keyring:"body",jacket:"body",coat:"body",laptop:"body",phone:"body",smartphone:"body",suitcase:"body",luggage:"body",camera:"body",mouse:"body",keyboard:"body",gloves:"body",scarf:"body",lunchbox:"body",skateboard:"body",shoes:"body",sneakers:"body",hat:"body",helmet:"body",bicycle:"body",bike:"body",speaker:"body",tablet:"body",kettle:"body",body:"body",
  sticker:"mark",stickers:"mark",decal:"mark",decals:"mark",patch:"mark",badge:"mark",logo:"mark",emblem:"mark",drawing:"mark",illustration:"mark",pattern:"mark",
  strap:"strap",band:"strap",loop:"strap",lanyard:"strap",case:"case",cover:"case",sleeve:"case",lining:"lining",zipper:"zipper",zip:"zipper",hood:"hood",handle:"handle",grip:"handle",cap:"lid",lid:"lid",cable:"cable",wire:"cable",cord:"cable",dial:"dial",face:"dial",keychain:"keychain",charm:"charm",tape:"tape",connector:"connector",
};
const motifAliases:Record<string,string>={cat:"cat",kitten:"cat",dog:"dog",puppy:"dog",fox:"fox",wolf:"wolf",bear:"bear",panda:"panda",frog:"frog",turtle:"turtle",whale:"whale",dolphin:"dolphin",shark:"shark",fish:"fish",bird:"bird",duck:"duck",owl:"owl",eagle:"eagle",rabbit:"rabbit",bunny:"rabbit",dinosaur:"dinosaur",dragon:"dragon",butterfly:"butterfly",bee:"bee",apple:"apple",cherry:"cherry",banana:"banana",flower:"flower",rose:"rose",tree:"tree",leaf:"leaf",mountain:"mountain",moon:"moon",crescent:"moon",sun:"sun",star:"star",heart:"heart",cross:"cross",bicycle:"bicycle",bike:"bicycle",rainbow:"rainbow",skull:"skull",rocket:"rocket",planet:"planet",snowflake:"snowflake"};
const brands:Record<string,string>={"north face":"north face",jansport:"jansport","hydro flask":"hydro flask",nalgene:"nalgene",sony:"sony",bose:"bose",apple:"apple",airpods:"apple",samsung:"samsung","galaxy buds":"samsung",lenovo:"lenovo",patagonia:"patagonia",columbia:"columbia",nike:"nike",adidas:"adidas",puma:"puma",canon:"canon",nikon:"nikon",fujifilm:"fujifilm",panasonic:"panasonic",logitech:"logitech",razer:"razer",microsoft:"microsoft",dell:"dell",asus:"asus",acer:"acer",anker:"anker",jbl:"jbl",bowers:"bowers",sennheiser:"sennheiser",casio:"casio",seiko:"seiko",citizen:"citizen",timex:"timex",swatch:"swatch",samsonite:"samsonite",tumi:"tumi",eastpak:"eastpak",stanley:"stanley",yeti:"yeti",thermos:"thermos",contigo:"contigo",camelbak:"camelbak"};
const uncertain=/\b(maybe|perhaps|possibly|probably|might|unsure|uncertain|or|approximately|roughly)\b|\b(?:not sure|cannot remember|can't remember|cannot recall|can't recall|looks like)\b/;
const boundary=new Set(["with","without","has","have","having","in","on","inside","outside","of","for","but","near"]);
const normalize=(s:string)=>s.toLowerCase().replace(/[’']/g,"").replace(/[-–]/g," ").replace(/[^a-z0-9.;,\s]/g," ").replace(/\s+/g," ").trim();

export function extractDetails(listing:Pick<MatchableListing,"title"|"description">):DetailFacts {
  const facts:DetailFacts={};
  const add=(field:DetailField,value:string,evidence:string)=>{
    const values=facts[field]??=[];
    if(!values.some(v=>v.value===value))values.push({value,evidence});
    facts[field]=values;
  };
  const text=[listing.title,listing.description].filter(Boolean).join(". ");
  // Work within clauses to avoid assigning a bag's color to a sticker or case.
  for(const original of text.split(/[.;,\n]/)) {
    const clause=normalize(original);if(!clause||uncertain.test(clause))continue;
    const tokens=clause.split(" ");
    const negated=(index:number)=>tokens.slice(Math.max(0,index-3),index).some(x=>["not","no","without","isnt","wasnt"].includes(x));
    const addAt=(field:DetailField,value:string,index:number)=>{if(!negated(index))add(field,value,original.trim());};
    for(let i=0;i<tokens.length;i++) {
      const color=colors[tokens[i]];
      if(!color||negated(i))continue;
      let scope:string|undefined;
      // Attributive: "black Sony headphones", "purple silicone case".
      for(let j=i+1;j<=Math.min(i+6,tokens.length-1);j++) {
        if(boundary.has(tokens[j]))break;
        if(anchors[tokens[j]]) {
          // Motifs are not the primary object in "red bicycle drawing".
          scope=anchors[tokens[j]];
          if(motifAliases[tokens[j]]&&["drawing","illustration","sticker","decal","logo","patch","badge"].includes(tokens[j+1]))scope="mark";
          break;
        }
      }
      // Predicative: "case is blue", "fox badge in red". Only a short link is allowed.
      if(!scope) for(let j=i-1;j>=Math.max(0,i-4);j--) {
        if(anchors[tokens[j]]) {scope=anchors[tokens[j]];break;}
        if(!["is","was","in","painted","colored","coloured","a","the"].includes(tokens[j]))break;
      }
      if(scope)addAt(`${scope}.color`,color,i);
    }
    // Compare sticker motifs only when the same kind of identifying mark is explicit.
    for(let i=0;i<tokens.length;i++) if(anchors[tokens[i]]==="mark"&&!negated(i)) {
      add("mark.presence","present",original.trim());
      for(let j=Math.max(0,i-3);j<=Math.min(tokens.length-1,i+3);j++) {
        if(motifAliases[tokens[j]])addAt("mark.motif",motifAliases[tokens[j]],j);
      }
    }
    if(/\b(?:no|without) (?:any )?(?:stickers?|decals?|patches?|badges?|logos?)\b/.test(clause))add("mark.presence","absent",original.trim());
    for(const [phrase,brand] of Object.entries(brands)) {
      const words=phrase.split(" ");
      for(let i=0;i<tokens.length;i++) {
        if(!words.every((w,j)=>tokens[i+j]===w)||negated(i))continue;
        if(tokens.slice(Math.max(0,i-3),i).some(w=>["for","fits","compatible"].includes(w)))continue;
        const after=tokens.slice(i+words.length,i+words.length+7);
        const firstAnchor=after.find(w=>anchors[w]);
        // A fruit sticker or a logo is not the manufacturer of the object.
        const implicit=phrase==="airpods"||phrase==="galaxy buds";
        if((implicit&&(!firstAnchor||!["mark"].includes(anchors[firstAnchor]))) || (firstAnchor&&anchors[firstAnchor]==="body"))add("brand",brand,original.trim());
        else if(i>0&&["by","brand"].includes(tokens[i-1]))add("brand",brand,original.trim());
      }
    }
    const size=clause.match(/\bsize (small|medium|large|xl|xxl|xs|s|m|l)\b/);
    if(size) {
      const aliases:Record<string,string>={s:"small",m:"medium",l:"large"};
      const index=tokens.indexOf(size[1]);addAt("size",aliases[size[1]]??size[1],index);
    }
    const initials=clause.match(/\b(?:initials|letters) ([a-z]{1,4})\b/)??clause.match(/\b([a-z]{2,4}) (?:stamped|embossed|engraved)\b/);
    if(initials&&!['the','are','has','with'].includes(initials[1]))addAt("initials",initials[1],tokens.indexOf(initials[1]));
    // Only explicit connector standards, not generic electrical or geometric words.
    for(const [pattern,value] of [[/\busb c\b/,"usb-c"],[/\bmicro usb\b/,"micro-usb"],[/\blightning (?:connector|plug|cable)\b/,"lightning"]] as const)
      if(pattern.test(clause)&&!clause.includes("not "))add("connector",value,original.trim());
  }
  return facts;
}

export function compareDetails(a:Pick<MatchableListing,"title"|"description">,b:Pick<MatchableListing,"title"|"description">):DetailComparison {
  const left=extractDetails(a),right=extractDetails(b),conflicts:DetailConflict[]=[];
  let compared=0;
  for(const field of Object.keys(left) as DetailField[]) {
    const x=left[field],y=right[field];
    // Multiple colors/motifs/brands in a slot are ambiguous, not a contradiction.
    if(x?.length!==1||y?.length!==1)continue;
    compared++;if(x[0].value!==y[0].value)conflicts.push({field,left:x[0],right:y[0]});
  }
  return {compared,conflicts};
}
