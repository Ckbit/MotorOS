import { due } from "./calc";
import { type Row, today } from "./model";
export function download(
  text: string,
  name: string,
  type = "application/json",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = "MotorOS-" + today() + "-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export async function attach(f: File, original: boolean) {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(f);
  });
  if (original || !f.type.startsWith("image/")) return { url, name: f.name };
  const im = new Image();
  im.src = url;
  await im.decode();
  const c = document.createElement("canvas"),
    s = Math.min(1, 1800 / Math.max(im.width, im.height));
  c.width = im.width * s;
  c.height = im.height * s;
  c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
  return {
    name: f.name.replace(/\.[^.]+$/, "") + ".jpg",
    url: c.toDataURL("image/jpeg", 0.86),
  };
}
export function ics(rows: Row[]) {
  const date = (d: string) => d.replaceAll("-", "");
  download(
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MotorOS//PT-BR",
      ...rows
        .filter(due)
        .flatMap((r) => [
          "BEGIN:VEVENT",
          "UID:" + r.id + "@motoros",
          "DTSTAMP:" +
            new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
            "Z",
          "DTSTART;VALUE=DATE:" + date(due(r)),
          "SUMMARY:" +
            r.name.replace(/[\\,;]/g, "\\$&").replace(/[\r\n]/g, " "),
          "END:VEVENT",
        ]),
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
    "agenda.ics",
    "text/calendar",
  );
}
const encode = (s: string) => new TextEncoder().encode(s);
const b64 = (b: ArrayBuffer) => {
  let s = "";
  const a = new Uint8Array(b);
  for (let i = 0; i < a.length; i += 8192)
    s += String.fromCharCode(...a.subarray(i, i + 8192));
  return btoa(s);
};
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function key(pass: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey(
    "raw",
    encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function encrypt(s: string, pass: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12)),
    salt = crypto.getRandomValues(new Uint8Array(16));
  return JSON.stringify({
    aes: 1,
    iv: b64(iv.buffer),
    salt: b64(salt.buffer),
    payload: b64(
      await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        await key(pass, salt),
        encode(s),
      ),
    ),
  });
}
export async function decrypt(s: string, pass: string) {
  const x = JSON.parse(s);
  return new TextDecoder().decode(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes(x.iv) },
      await key(pass, bytes(x.salt)),
      bytes(x.payload),
    ),
  );
}
