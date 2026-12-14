import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  detectImageType,
  detectImageTypeFromBuffer,
} from "../../src/services/imageValidationService.js";

const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const webpBytes = Buffer.concat([
  Buffer.from("RIFF"),
  Buffer.from([0, 0, 0, 0]),
  Buffer.from("WEBP"),
]);

describe("imageValidationService", () => {
  test("распознаёт PNG по сигнатуре", () => {
    expect(detectImageTypeFromBuffer(pngBytes)).toBe("image/png");
  });

  test("распознаёт JPEG по сигнатуре", () => {
    expect(detectImageTypeFromBuffer(jpegBytes)).toBe("image/jpeg");
  });

  test("распознаёт WebP по сигнатуре", () => {
    expect(detectImageTypeFromBuffer(webpBytes)).toBe("image/webp");
  });

  test("текст и произвольные данные не считаются изображением", () => {
    expect(detectImageTypeFromBuffer(Buffer.from("<script>alert(1)</script>"))).toBeNull();
  });

  test("RIFF-файл, не являющийся WebP, отклоняется", () => {
    const wav = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WAVE")]);
    expect(detectImageTypeFromBuffer(wav)).toBeNull();
  });

  describe("чтение файла с диска", () => {
    let dir;

    beforeAll(async () => {
      dir = await mkdtemp(join(tmpdir(), "img-test-"));
    });

    afterAll(() => rm(dir, { recursive: true, force: true }));

    test("тип определяется по содержимому, а не по расширению", async () => {
      const file = join(dir, "photo.png");
      await writeFile(file, jpegBytes);
      await expect(detectImageType(file)).resolves.toBe("image/jpeg");
    });

    test("файл с расширением .jpg, но чужим содержимым отклоняется", async () => {
      const file = join(dir, "fake.jpg");
      await writeFile(file, "just text");
      await expect(detectImageType(file)).resolves.toBeNull();
    });
  });
});
