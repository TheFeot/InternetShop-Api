import {
  allowedImageMimeTypes,
  createImageFilename,
} from "../../src/utils/fileName.js";

describe("createImageFilename", () => {
  test("имя состоит из UUID и расширения по типу файла", () => {
    expect(createImageFilename("image/png")).toMatch(
      /^[0-9a-f-]{36}\.png$/,
    );
    expect(createImageFilename("image/jpeg")).toMatch(/\.jpg$/);
    expect(createImageFilename("image/webp")).toMatch(/\.webp$/);
  });

  test("имена не повторяются", () => {
    expect(createImageFilename("image/png")).not.toBe(
      createImageFilename("image/png"),
    );
  });

  test("разрешены только jpeg, png и webp", () => {
    expect(allowedImageMimeTypes.sort()).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
  });
});
