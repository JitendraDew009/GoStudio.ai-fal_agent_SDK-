import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { buildImageEditRequest } from "../src/lib/falImageRequest";
import {
  readReferences,
  MAX_REFERENCES,
  MAX_REFERENCE_BYTES,
} from "../src/lib/references";

test("references stay after the product and require approval", () => {
  const input = {
    prompt: "Use the logo",
    imageUrl: "https://example.com/product.jpg",
    platform: "Website" as const,
    approved: true,
  };
  const referenceUrls = [
    "https://example.com/logo.png",
    "https://example.com/frames.webp",
  ];
  const single = buildImageEditRequest(input).input;
  assert.deepEqual(single.image_urls, [input.imageUrl]);
  assert.equal(single.prompt, input.prompt);
  const request = buildImageEditRequest({ ...input, referenceUrls }).input;
  assert.deepEqual(request.image_urls, [input.imageUrl, ...referenceUrls]);
  assert.equal(request.num_images, 1);
  assert.throws(() =>
    buildImageEditRequest({ ...input, referenceUrls, approved: false }),
  );
  assert.throws(() =>
    buildImageEditRequest({
      ...input,
      referenceUrls: ["http://example.com/logo"],
    }),
  );
  assert.throws(() =>
    buildImageEditRequest({
      ...input,
      referenceUrls: [...referenceUrls, ...referenceUrls],
    }),
  );
});

test("reference form validation rejects raw clips, mismatched types, oversized and extra files", async () => {
  const image = readFileSync("public/photos/coffee.webp");
  const data = new FormData();
  assert.deepEqual(await readReferences(data), []);
  for (let i = 0; i < MAX_REFERENCES; i++)
    data.append(
      "reference",
      new File([image], "sample.webp", { type: "image/webp" }),
    );
  assert.equal((await readReferences(data))?.length, MAX_REFERENCES);
  data.append(
    "reference",
    new File([image], "extra.webp", { type: "image/webp" }),
  );
  assert.equal(await readReferences(data), null);
  for (const type of ["video/mp4", "image/jpeg", "image/svg+xml"]) {
    data.set("reference", new File([image], "invalid", { type }));
    assert.equal(await readReferences(data), null);
  }
  data.set(
    "reference",
    new File([image, new Uint8Array(MAX_REFERENCE_BYTES)], "large.webp", {
      type: "image/webp",
    }),
  );
  assert.equal(await readReferences(data), null);
});
