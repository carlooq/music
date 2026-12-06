import { positionFor } from "../server/word-game/score.js";

export default async function handleWord(req,res) {
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Content-Type","application/json; charset=utf-8");
  function reply(status, body) {
    res.statusCode=status;
    res.end(JSON.stringify(body));
  }
  if (req.method !== "POST") {
    res.setHeader("Allow","POST");
    return reply(405,{error:"method"});
  }
  let body=req.body;
  try {
    if (body === undefined) {
      let text="";
      for await (const chunk of req) {
        text+=chunk;
        if (text.length>1024) return reply(413,{error:"size"});
      }
      body=text;
    }
    if (typeof body==="string") body=JSON.parse(body);
  } catch { return reply(400,{error:"json"}); }
  const word=typeof body?.word==="string" ? body.word.trim().normalize("NFC").toLocaleLowerCase("pl") : "";
  if (word.length>96 || !/^[\p{L}]+(?:[-’'][\p{L}]+)*$/u.test(word)) return reply(400,{error:"word"});
  return reply(200,{rank:positionFor(word)});
}
