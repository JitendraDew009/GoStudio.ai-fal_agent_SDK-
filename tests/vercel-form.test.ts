import test from "node:test";
import assert from "node:assert/strict";
import { readStudioForm, VERCEL_BODY_LIMIT } from "../src/lib/studioRequest";
import { uploadBudgets } from "../src/components/studio/prepareReference";

function multipart(sizes: number[]) {
  const form = new FormData();
  form.append("message", "界".repeat(10000));
  sizes.forEach((size, i) =>
    form.append(
      i ? "reference" : "image",
      new File([new Uint8Array(size)], "sample.png", { type: "image/png" }),
    ),
  );
  return new Request("http://localhost/api/chat", {
    method: "POST",
    body: form,
  });
}

test("a budgeted product and three references fit with UTF-8 text and multipart overhead", async () => {
  const sizes = uploadBudgets([4000000, 1500000, 1500000, 1500000]);
  const req = multipart(sizes);
  const size = (await req.clone().arrayBuffer()).byteLength;
  assert.ok(size > 4030000 - 4 && size < VERCEL_BODY_LIMIT);
  const result = await readStudioForm(req, VERCEL_BODY_LIMIT);
  assert.ok(result instanceof FormData);
  assert.equal(result.getAll("reference").length, 3);
  assert.equal((result.get("image") as File).size, sizes[0]);
});

test("combined request fails at 413 even when content-length is missing or misleading", async () => {
  for (const length of [null, "1", "9999999"]) {
    const req = multipart([4000000, 340000]);
    if (length) req.headers.set("content-length", length);
    const result = await readStudioForm(req, VERCEL_BODY_LIMIT);
    assert.ok(result instanceof Response);
    assert.equal(result.status, 413);
  }
});
