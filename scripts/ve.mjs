#!/usr/bin/env node
// ve.mjs <bộ> [cảnh] [--chi-in]
// Vẽ 1 bộ ảnh điện ảnh giữ nguyên khuôn mặt, qua tab muse.ai trong trình duyệt của chính bạn (Chrome DevTools Protocol).
// --chi-in: chỉ in prompt để dán vào công cụ khác. Biến môi trường: CDP_PORT (mặc định 9222).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKILL = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONG = process.env.CDP_PORT || "9222";
const cho = (ms) => new Promise((r) => setTimeout(r, ms));
const docJson = (ten) => JSON.parse(fs.readFileSync(fs.existsSync(ten) ? ten : path.join(SKILL, "config", ten), "utf8"));
const thoat = (loi) => { console.error(loi); process.exit(1); };

const doi = process.argv.slice(2);
const chiIn = doi.includes("--chi-in");
const [tenBo, motCanh] = doi.filter((x) => !x.startsWith("--"));
const BO = docJson("bo-canh.json");
const NV = docJson("nhan-vat.json");
if (!BO[tenBo]) thoat(`Dùng: ve.mjs <bộ> [cảnh] [--chi-in]\nCác bộ: ${Object.keys(BO).join(", ")}`);
const { phong_cach, canh } = BO[tenBo];
if (motCanh && !canh[motCanh]) thoat(`Bộ ${tenBo} có các cảnh: ${Object.keys(canh).join(", ")}`);
const dsCanh = motCanh ? [motCanh] : Object.keys(canh);

const prompt = (c) => [
  `Still frame from an award-winning theatrical feature film, starring the SAME ${NV.nguoi} shown in the attached images (one person; the last image is a close-up of the face).`,
  `FACE CONSISTENCY IS THE TOP PRIORITY: copy the face exactly from the close-up: same face shape and jawline, eyebrows, eyes, nose, lips and skin tone, ${NV.toc} unless the scene requires another hairstyle.`,
  "Ignore the clothes and background of the attached images. Do NOT copy the head tilt, pose or smile of the attached images: choose a fresh head angle, gaze and expression that suits this scene.",
  `${phong_cach} Scene: ${canh[c]}`,
  "The face is large enough in the frame, sharp, well lit and clearly visible; framing from waist-up or closer unless stated. Only one person.",
  NV.linh_vat ? `If there is a ${NV.linh_vat}: only one, correct anatomy.` : "",
  "Look: ARRI Alexa, anamorphic lens, motivated dramatic light, atmospheric depth, rich cinematic colour grade, subtle halation and film grain. Real human detail: visible pores, stray hairs, real fabric texture; no airbrushed or plastic skin, no glowing outline. Natural hands with five fingers. No text, no logo, no watermark.",
].filter(Boolean).join(" ");

if (chiIn) {
  for (const c of dsCanh) console.log(`\n### ${tenBo} / ${c} (${NV.ti_le})\n${prompt(c)}`);
  process.exit(0);
}

const MAU = NV.anh_mau.map((f) => path.resolve(f));
for (const f of MAU) if (!fs.existsSync(f)) thoat(`Thiếu ảnh mẫu ${f}. Chạy scripts/chuan-bi-mat.sh trước.`);

async function moTab() {
  let tab;
  try { tab = await (await fetch(`http://127.0.0.1:${CONG}/json/new?https://muse.ai/thread/new`, { method: "PUT" })).json(); }
  catch { throw Object.assign(new Error(`Không thấy trình duyệt ở cổng ${CONG}. Mở trình duyệt theo README.`), { dung: true }); }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((ok, loi) => { ws.onopen = ok; ws.onerror = () => loi(new Error("Không nối được tab Muse")); });
  let id = 0;
  const doiTra = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); const p = doiTra.get(m.id); if (p) { doiTra.delete(m.id); m.error ? p.loi(new Error(m.error.message)) : p.ok(m.result); } };
  ws.onclose = () => { for (const p of doiTra.values()) p.loi(new Error("Tab Muse bị đóng")); doiTra.clear(); };
  const goi = (method, params = {}) => new Promise((ok, loi) => {
    const i = ++id;
    const hen = setTimeout(() => { doiTra.delete(i); loi(new Error(`Muse không trả lời ${method}`)); }, 60000);
    doiTra.set(i, { ok: (r) => { clearTimeout(hen); ok(r); }, loi: (e) => { clearTimeout(hen); loi(e); } });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const js = async (expression) => {
    const r = await goi("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`Lỗi trên trang Muse: ${r.exceptionDetails.text}`);
    return r.result.value;
  };
  const dong = async () => { try { ws.close(); } catch {} await fetch(`http://127.0.0.1:${CONG}/json/close/${tab.id}`).catch(() => {}); };
  return { goi, js, dong };
}

const O_NHAP = "document.querySelector('textarea[aria-label=Message], [contenteditable=true][aria-label=Message]')";
const DINH_KEM = "document.querySelectorAll('button[aria-label=\"Remove attachment\"]').length";
// Chỉ nhận ảnh nằm sau đúng lệnh có mã riêng, và là ảnh do Muse vẽ (không phải ảnh mẫu vừa gửi)
const nutAnh = (ma) => `(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let m=null,n;while((n=w.nextNode()))if(n.nodeValue.includes('${ma}'))m=n.parentElement;if(!m)return null;return [...document.querySelectorAll("button[aria-label^='Open generated image']")].filter(b=>m.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING).pop()||null})()`;
// Bỏ bảng trạng thái và nhật ký ở thanh bên (có chữ "Failed" của việc khác), chỉ giữ câu trả lời cho lệnh này
const traLoi = (ma) => `(()=>{const t=document.body.innerText;const i=t.lastIndexOf('${ma}');if(i<0)return '';const d=t.slice(i).split('\\n').slice(1).map(x=>x.trim());const c=d.findIndex(x=>/^(Muse|Connected|Today|Yesterday|Message)$/.test(x));return (c<0?d:d.slice(0,c)).join('\\n').slice(0,1500)})()`;

async function choToi(dk, giay, loi) {
  for (let i = 0; i < giay; i++) { if (await dk()) return; await cho(1000); }
  throw new Error(loi);
}

async function veMot(c, out) {
  const { goi, js, dong } = await moTab();
  try {
    await goi("Emulation.setFocusEmulationEnabled", { enabled: true });
    await goi("Page.bringToFront"); // tab nằm dưới tab khác thì Muse không hiện ảnh
    await choToi(() => js(`!!${O_NHAP}`), 60, "Không thấy ô nhập của Muse. Kiểm tra đã đăng nhập chưa.");
    await cho(1500);

    const { root } = await goi("DOM.getDocument", { depth: 0 });
    const { nodeId } = await goi("DOM.querySelector", { nodeId: root.nodeId, selector: "input[type=file]" });
    if (!nodeId) throw new Error("Không thấy ô tải ảnh của Muse");
    await goi("DOM.setFileInputFiles", { nodeId, files: MAU });
    await choToi(async () => (await js(DINH_KEM)) >= MAU.length, 30, "Muse không nhận ảnh mẫu");
    await cho(3000);

    const ma = `anh-${Date.now().toString(36)}`;
    await js(`${O_NHAP}.focus()`);
    await goi("Input.insertText", { text: `New request (${ma}). Create one new IMAGE (not a video), ${NV.ti_le}, photorealistic. ${prompt(c)}` });
    await cho(600);
    await goi("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
    await goi("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });

    const het = Date.now() + 5 * 60e3;
    let ket = 0;
    while (!(await js(`!!${nutAnh(ma)}`))) {
      if (Date.now() > het) throw new Error("Quá 5 phút chưa có ảnh");
      await cho(4000);
      ket = (await js("document.body.innerText.includes('Still sending')")) ? ket + 1 : 0;
      if (ket >= 12) throw new Error("Lệnh kẹt, chưa gửi tới Muse");
      const tl = await js(traLoi(ma));
      if (/reached .{0,40}limit|limit reached|try again later|chạm giới hạn|hết hạn mức|thử lại sau/i.test(tl)) throw Object.assign(new Error(`Muse báo hết lượt: ${tl.slice(0, 200)}`), { dung: true });
      if (/lỗi hệ thống|chưa tạo được|system error|(generation|image) failed|failed to (create|generate)/i.test(tl)) throw new Error(`Muse vẽ hỏng: ${tl.trim().split("\n").filter(Boolean).slice(0, 2).join(" ").slice(0, 200)}`);
      if (/can.t help|unable to (create|generate)|couldn.t (create|generate)|against .{0,30}polic|không thể tạo|không tạo được/i.test(tl)) throw Object.assign(new Error(`Muse từ chối cảnh này: ${tl.slice(0, 200)}`), { boQua: true });
    }
    await cho(3000);

    // Ảnh trong khung chat là bản thu nhỏ: bấm chuột thật để mở bản gốc
    const [x, y] = await js(`(async()=>{const b=${nutAnh(ma)};b.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,1500));const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await goi("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: 1 });
    const LON = "[...document.querySelectorAll('img')].filter(i=>i.complete&&Math.max(i.naturalWidth,i.naturalHeight)>=1200&&!i.closest(\"button[aria-label^='Open generated image']\")).pop()";
    await choToi(() => js(`!!${LON}`), 30, "Không mở được bản gốc của ảnh");
    const b64 = await js(`(async()=>{const i=${LON};const b=await (await fetch(i.currentSrc||i.src)).blob();return await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(b)})})()`);
    const tam = `${out}.tam`; // Muse trả webp dù tên file là gì, nên luôn đổi sang JPG
    fs.writeFileSync(tam, Buffer.from(b64, "base64"));
    try { execFileSync("ffmpeg", ["-v", "error", "-y", "-i", tam, "-frames:v", "1", "-q:v", "1", out]); } finally { fs.rmSync(tam, { force: true }); }
  } finally { await dong(); }
}

const thuMuc = path.join("anh", tenBo);
fs.mkdirSync(thuMuc, { recursive: true });
const thieu = [];
for (const c of dsCanh) {
  const out = path.join(thuMuc, `${c}.jpg`);
  if (fs.existsSync(out)) { console.log(`Bỏ qua ${c} (đã có)`); continue; }
  for (let lan = 1; lan <= 3; lan++) {
    try { const t0 = Date.now(); await veMot(c, out); console.log(`Xong ${out} (${Math.round((Date.now() - t0) / 1000)} giây)`); break; }
    catch (e) {
      console.error(`${c}, lần ${lan}: ${e.message}`);
      if (e.dung) process.exit(2);
      if (e.boQua || lan === 3) { thieu.push(c); break; }
      await cho(lan * 15000);
    }
  }
}
console.log(thieu.length ? `Còn thiếu: ${thieu.join(", ")}` : "Đủ ảnh.");
process.exit(thieu.length ? 1 : 0);
