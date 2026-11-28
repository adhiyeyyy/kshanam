import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import { referenceSoundtrack, royalSoundtrack } from "../../templates/ivory-botanical/v3/soundtrack.ts";
import { processMedia, IMAGE_LIMIT, AUDIO_LIMIT } from "./media-processing.ts";
import { placementsSchema } from "./media-input.ts";
import { draftToRenderModel } from "./mapping.ts";
import { InvitationRenderer } from "./renderer.ts";
import { defaultSections } from "./authoring.ts";

mock.module("server-only", { namedExports: {} });
const { promoteMedia, publishedMediaIdentity } = await import("./media.ts");
const id = "00000000-0000-4000-8000-000000000901";
const revision = "00000000-0000-4000-8000-000000000902";
const asset = "00000000-0000-4000-8000-000000000903";

test("images decode, resize without distortion, strip metadata, and reject malformed/type/size/dimension/animation inputs", async () => {
  for (const [format, extension, mime] of [["jpeg","jpg","image/jpeg"],["png","png","image/png"],["webp","webp","image/webp"]] as const) {
    const original = await sharp({ create: { width: 3200, height: 2400, channels: 3, background: "#78876b" } }).toFormat(format).withMetadata().toBuffer();
    const processed = await processMedia(new File([original], `../../camera.${extension}`, { type: mime }), "image");
    assert.equal(processed.width,1600); assert.equal(processed.height,1200);
    assert.equal(processed.mime,"image/webp");
    const meta = await sharp(processed.buffer).metadata();
    assert.equal(meta.exif,undefined); assert.equal(meta.icc,undefined);
    await assert.rejects(processMedia(new File([original], "wrong.svg", { type: mime }), "image"));
    await assert.rejects(processMedia(new File([original], `wrong.${extension}`, { type: "text/html" }), "image"));
  }
  await assert.rejects(processMedia(new File(["<script>bad</script>"],"fake.jpg",{type:"image/jpeg"}),"image"));
  await assert.rejects(processMedia(new File([new Uint8Array(IMAGE_LIMIT+1)],"large.jpg",{type:"image/jpeg"}),"image"),/10 MiB/);
  const huge = await sharp({create:{width:7000,height:6000,channels:3,background:"white"}}).png().toBuffer();
  await assert.rejects(processMedia(new File([huge],"huge.png",{type:"image/png"}),"image"));
  const svg = Buffer.from('<svg width="30" height="20"><rect width="30" height="20"/></svg>');
  await assert.rejects(processMedia(new File([svg],"fake.png",{type:"image/png"}),"image"));
});

test("audio validates complete MP3 framing, strips tags, limits size/duration, rejects unsupported and truncated files", async () => {
  const frame = Buffer.alloc(417); frame.set([255,251,144,0]);
  const body = Buffer.concat([frame,frame]);
  const tag = Buffer.from([73,68,51,4,0,0,0,0,0,0]);
  const output = await processMedia(new File([tag,body],"tone.mp3",{type:"audio/mpeg"}),"audio");
  assert.deepEqual(output.buffer,body); assert.equal(output.duration,53);
  for (const file of [new File([body],"tone.m4a",{type:"audio/mp4"}),new File(["fake"],"tone.mp3",{type:"audio/mpeg"}),
    new File([body.subarray(0,-1)],"cut.mp3",{type:"audio/mpeg"}),new File([new Uint8Array(AUDIO_LIMIT+1)],"huge.mp3",{type:"audio/mpeg"})]) await assert.rejects(processMedia(file,"audio"));
});

test("placements enforce alt/caption, unique ordering, one hero/audio and gallery count; mapper excludes operational fields", () => {
  const placement = {id:asset,role:"hero",order:0,alt:"Couple portrait",caption:"<script>caption</script>",enabled:true};
  assert.equal(placementsSchema.parse([placement])[0].caption,placement.caption);
  for (const plan of [[{...placement,alt:" "}],[{...placement,caption:"x".repeat(301)}],[placement,placement]]) assert.throws(()=>placementsSchema.parse(plan));
  const source = { templateId:"ivory-botanical",templateVersion:2,
    version:{title:"One and Two",locale:"en-IN",timezone:"Asia/Kolkata",welcome:"Welcome",closing:"With love",primaryEventKey:"primary"},
    people:[{key:"person-1",name:"One",role:"partner",family:null},{key:"person-2",name:"Two",role:"partner",family:null}],
    venues:[{key:"venue",name:"Garden",address:"Address",mapUrl:null}],
    events:[{key:"primary",title:"Wedding",start:"2030-11-10T04:30:00Z",timezone:"Asia/Kolkata",venueKey:"venue",date:"2030-11-10",time:"10:00"}],
    sections:[...defaultSections,{type:"gallery",enabled:true,order:50}],
    media:[{...placement,kind:"image",mime:"image/webp",width:800,height:600,bytes:1200,url:`/media/${revision}/${asset}`,private_source_key:"PRIVATE-ORIGINAL"},
      {...placement,id,role:"audio",kind:"audio",mime:"audio/mpeg",alt:"",width:null,height:null,bytes:1000,url:`/media/${revision}/${id}`,caption:"Original tone"}],
  };
  assert.throws(() => draftToRenderModel(source));
  Reflect.deleteProperty(source.media[0], "private_source_key");
  const model=draftToRenderModel(source);
  assert.ok(!JSON.stringify(model).includes("PRIVATE")); assert.ok(!JSON.stringify(model).includes('"bytes"'));
  const html=renderToStaticMarkup(createElement(InvitationRenderer,{data:model,template:{id:"ivory-botanical",version:2}}));
  assert.match(html,/<img[^>]*width="800"[^>]*height="600"/); assert.match(html,/loading="eager"/);
  assert.match(html,/controls=""/); assert.match(html,/preload="none"/); assert.doesNotMatch(html,/autoplay|<script>caption/);
  source.media.push({ ...source.media[0], id: revision, role: "gallery", url: `/media/${revision}/${revision}`, order: 1 });
  source.media.push({ ...source.media[0], id: id.replace(/901$/, "904"), role: "gallery", url: `/media/${revision}/${id.replace(/901$/, "904")}`, order: 0 });
  const galleryModel = draftToRenderModel(source);
  const gallery = galleryModel.sections.find((s) => s.type === "gallery")!;
  assert.ok(gallery.type === "gallery");
  assert.deepEqual(gallery.content.imageIds, [id.replace(/901$/, "904"), revision]);
  const galleryHtml = renderToStaticMarkup(createElement(InvitationRenderer,{data:galleryModel,template:{id:"ivory-botanical",version:2}}));
  assert.match(galleryHtml, /loading="lazy"/);
  source.media[1].enabled=false;
  assert.equal(draftToRenderModel(source).audio,undefined);
  assert.doesNotMatch(renderToStaticMarkup(createElement(InvitationRenderer,{data:draftToRenderModel(source),template:{id:"ivory-botanical",version:2}})), /<audio/);
  source.media[1].enabled=true;
  assert.ok(draftToRenderModel(source).audio);
});

test("promotion validates ownership/checksum, fails without publication, and safely reuses only identical staged copies", async () => {
  const buffer=Buffer.from("derivative");
  const { createHash }=await import("node:crypto");
  const checksum=createHash("sha256").update(buffer).digest("hex");
  let path=`draft/invitations/${id}/${asset}/image.webp`, failed=false, changed=false, writes=0;
  const client={rpc:async()=>({data:[{id:asset,path,checksum,role:"hero"}],error:null}),storage:{from:()=>({
    download:async()=>({data:new Blob([changed?Buffer.from("changed"):buffer]),error:null}),
    upload:async(_path:string,_buffer:Buffer,options:{upsert:boolean})=>{assert.equal(options.upsert,false);writes++;return {error:failed?{message:"fail"}:null};},
  })}};
  await promoteMedia(client as never,id,id,revision); assert.equal(writes,1);
  failed=true; await promoteMedia(client as never,id,id,revision);
  changed=true; await assert.rejects(promoteMedia(client as never,id,id,revision),/checksum/);
  path=`draft/invitations/${revision}/${asset}/image.webp`; await assert.rejects(promoteMedia(client as never,id,id,revision),/ownership/);
  const identity=publishedMediaIdentity(id,revision,asset,"hero");
  assert.match(identity.path,new RegExp(`/versions/${revision}/`));
  assert.notEqual(identity.path,publishedMediaIdentity(id,id,asset,"hero").path);
});

test("controlled media delivery denies draft/missing content, serves bounded immutable bytes and supports audio ranges", async () => {
  const buffer=Buffer.from("test-audio-bytes");
  const { createHash }=await import("node:crypto");
  let visible=true, bundled=false, downloads=0;
  mock.module("../supabase/service.ts",{namedExports:{createServiceClient:()=>({rpc:async()=>({data:visible?{bucket:"invitation-published",path:"private-operational-path",mime:"audio/mpeg",bytes:bundled?referenceSoundtrack.bytes:buffer.length,checksum:bundled?referenceSoundtrack.checksum:createHash("sha256").update(buffer).digest("hex"),published:true}:null,error:null}),
    storage:{from:()=>({download:async()=>{downloads++;return {data:new Blob([buffer]),error:null};}})}})}});
  process.env.NEXT_PUBLIC_SUPABASE_URL="https://unit.example.invalid";process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="unit-public";process.env.SUPABASE_SECRET_KEY="unit-secret";
  let code=ts.transpileModule(await readFile(new URL("../../app/media/[version]/[asset]/route.ts",import.meta.url),"utf8"),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
  for(const [name,target] of [["zod",import.meta.resolve("zod")],["@/lib/supabase/service",new URL("../supabase/service.ts",import.meta.url).href],["@/lib/env/surface",new URL("../env/surface.ts",import.meta.url).href],["@/templates/ivory-botanical/v3/soundtrack",new URL("../../templates/ivory-botanical/v3/soundtrack.ts",import.meta.url).href]])code=code.replace(`from "${name}"`,`from ${JSON.stringify(target)}`);
  const {GET}=await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
  const params=Promise.resolve({version:revision,asset});
  const response=await GET(new Request("https://unit.example.invalid/media"),{params});
  assert.equal(response.status,200); assert.equal(response.headers.get("X-Content-Type-Options"),"nosniff");
  assert.equal(response.headers.get("Content-Length"),String(buffer.length)); assert.deepEqual(Buffer.from(await response.arrayBuffer()),buffer);
  const ranged=await GET(new Request("https://unit.example.invalid/media",{headers:{range:"bytes=2-5"}}),{params});
  assert.equal(ranged.status,206); assert.equal(await ranged.text(),buffer.subarray(2,6).toString());
  assert.equal((await GET(new Request("https://unit.example.invalid/media",{headers:{range:"bytes=999-"}}),{params})).status,416);
  const before=downloads; bundled=true;
  const redirect=await GET(new Request("https://unit.example.invalid/media"),{params});
  assert.equal(redirect.status,307); assert.equal(redirect.headers.get("Location"),referenceSoundtrack.url);
  assert.equal(redirect.headers.get("Cache-Control"),"private, no-store"); assert.equal(downloads,before);
  visible=false; assert.equal((await GET(new Request("https://unit.example.invalid/media"),{params})).status,404);
});


test("the reference soundtrack uploads without changing its MPEG audio frames", async () => {
  const original = await readFile(new URL("../../public/templates/ivory-botanical/v3/reference-song-16604c7d9eb7.mp3", import.meta.url));
  const result = await processMedia(new File([original], "reference-song.mp3", { type: "audio/mpeg" }), "audio");
  assert.deepEqual(result.buffer, original);
  assert.equal(result.checksum, referenceSoundtrack.checksum);
  assert.equal(result.bytes, referenceSoundtrack.bytes);
  assert.ok(result.duration! > 96000 && result.duration! < 98000);
});

test("Royal Grace audio preserves its complete normalized MPEG stream for studio upload", async () => {
  const original = await readFile(new URL("../../public" + royalSoundtrack.url, import.meta.url));
  const result = await processMedia(new File([original], "royal-grace.mp3", { type: "audio/mpeg" }), "audio");
  assert.deepEqual(result.buffer, original);
  assert.equal(result.checksum, royalSoundtrack.checksum);
  assert.equal(result.bytes, royalSoundtrack.bytes);
  assert.equal(result.duration, 99867);
});
