export type IdDocumentBody = {
  kind: "inline";
  contentType: string;
  body: Buffer;
};

export type IdDocumentFile = {
  kind: "file";
  path: string;
};

export type IdDocumentRedirect = {
  kind: "redirect";
  url: string;
};

export type ResolvedIdDocument = IdDocumentBody | IdDocumentFile | IdDocumentRedirect;

function sniffContentType(body: Buffer, declared: string): string {
  if (body.length >= 8 && body[0] === 0x89 && body[1] === 0x50 && body[2] === 0x4e && body[3] === 0x47) {
    return "image/png";
  }
  if (body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) {
    return "image/jpeg";
  }
  if (body.length >= 4 && body.subarray(0, 4).toString("ascii") === "%PDF") {
    return "application/pdf";
  }
  return declared;
}

export function resolveIdDocument(stored: string): ResolvedIdDocument {
  const value = stored.trim();
  if (value.startsWith("data:")) {
    const match = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(value);
    if (!match || !match[3]) {
      throw new Error("ID document not found");
    }
    const declared = match[1] || "application/octet-stream";
    const body = match[2] ? Buffer.from(match[3], "base64") : Buffer.from(decodeURIComponent(match[3]), "utf8");
    if (!body.length) throw new Error("ID document not found");
    return { kind: "inline", contentType: sniffContentType(body, declared), body };
  }
  if (value.startsWith("https://") || value.startsWith("http://")) {
    return { kind: "redirect", url: value };
  }
  return { kind: "file", path: value };
}
