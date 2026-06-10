import { describe, expect, it } from "vitest";
import type { Asset } from "@clipforge/shared";
import { getAssetPreviewPath } from "./assets";

function createAsset(overrides: Partial<Asset>): Asset {
	return {
		id: "asset-1",
		projectId: "project-1",
		type: "image",
		name: "sample.png",
		url: "/uploads/project-1/sample.png",
		storageKey: "project-1/sample.png",
		mimeType: "image/png",
		sizeBytes: 1024,
		createdAt: "2026-06-10T00:00:00.000Z",
		...overrides,
	};
}

describe("getAssetPreviewPath", () => {
	it("uses the original image for image assets", () => {
		const asset = createAsset({
			type: "image",
			thumbnailUrl: "/uploads/project-1/broken-thumb.jpg",
		});

		expect(getAssetPreviewPath(asset)).toBe(asset.url);
	});

	it("uses a generated thumbnail for video assets", () => {
		const asset = createAsset({
			type: "video",
			mimeType: "video/mp4",
			thumbnailUrl: "/uploads/project-1/thumb.jpg",
		});

		expect(getAssetPreviewPath(asset)).toBe(asset.thumbnailUrl);
	});

	it("returns undefined when a video has no thumbnail", () => {
		const asset = createAsset({
			type: "video",
			mimeType: "video/mp4",
			thumbnailUrl: undefined,
		});

		expect(getAssetPreviewPath(asset)).toBeUndefined();
	});
});
