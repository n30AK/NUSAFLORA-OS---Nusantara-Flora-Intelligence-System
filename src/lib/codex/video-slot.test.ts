import { describe, expect, it } from "vitest";
import {
  periksaTautanVideo,
  periksaKelengkapan,
  MAX_VIDEO,
  VIDEO_SLOTS,
  videoStatus,
} from "./video-slot";

const good = {
  judul: "Cara memanen jahe merah",
  tautan: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  kontributor: "Petani Kediri",
  isi: "Memperlihatkan cara mencabut rimpang tanpa merusak akar serabut.",
};

describe("slot video komunitas", () => {
  it("accepts a single YouTube video", () => {
    expect(periksaTautanVideo(good)).toEqual({ ok: true, platform: "youtube" });
  });

  it("accepts a single TikTok video", () => {
    const v = periksaTautanVideo({
      ...good,
      tautan: "https://www.tiktok.com/@dapurdesa/video/7412345678901234567",
    });
    expect(v).toEqual({ ok: true, platform: "tiktok" });
  });

  it("rejects a channel or search page — those are not one video", () => {
    for (const u of [
      "https://www.youtube.com/results?search_query=jamu",
      "https://www.youtube.com/@petanikita",
      "https://www.youtube.com/channel/UCabc",
      "https://www.youtube.com/",
    ]) {
      const v = periksaTautanVideo({ ...good, tautan: u });
      expect(v.ok).toBe(false);
    }
  });

  it("rejects a watch link without a video id", () => {
    const v = periksaTautanVideo({
      ...good,
      tautan: "https://www.youtube.com/watch",
    });
    expect(v.ok).toBe(false);
  });

  it("rejects a TikTok profile", () => {
    const v = periksaTautanVideo({
      ...good,
      tautan: "https://www.tiktok.com/@dapurdesa",
    });
    expect(v.ok).toBe(false);
  });

  it("accepts youtu.be short links", () => {
    expect(
      periksaTautanVideo({ ...good, tautan: "https://youtu.be/dQw4w9WgXcQ" }),
    ).toEqual({
      ok: true,
      platform: "youtube",
    });
  });

  it("refuses plain http", () => {
    const v = periksaTautanVideo({
      ...good,
      tautan: "http://youtube.com/watch?v=abc123",
    });
    expect(v.ok).toBe(false);
  });

  it("refuses domains outside the two platforms", () => {
    const v = periksaTautanVideo({
      ...good,
      tautan: "https://vimeo.com/123456",
    });
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.reason).toMatch(/YouTube dan TikTok/);
  });

  it("refuses garbage input", () => {
    expect(periksaTautanVideo({ ...good, tautan: "bukan tautan" }).ok).toBe(
      false,
    );
    expect(periksaTautanVideo({ ...good, tautan: "" }).ok).toBe(false);
  });

  it("asks for a sentence describing the video", () => {
    expect(periksaKelengkapan({ ...good, isi: "bagus" })).toMatch(
      /satu kalimat/i,
    );
    expect(periksaKelengkapan(good)).toBeNull();
  });

  it("requires the contributor's name so credit follows the work", () => {
    expect(periksaKelengkapan({ ...good, kontributor: "" })).toMatch(
      /kontributor/i,
    );
  });

  it("starts empty and says so instead of inventing videos", () => {
    expect(VIDEO_SLOTS.length).toBe(0);
    const s = videoStatus();
    expect(s.max).toBe(MAX_VIDEO);
    expect(s.max).toBe(6);
    expect(s.terisi).toBe(0);
    expect(s.kosong).toBe(6);
    expect(s.penuh).toBe(false);
  });
});
