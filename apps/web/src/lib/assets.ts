import type { Asset } from "@clipforge/shared";

export function getAssetPreviewPath(asset: Asset): string | undefined {
	if (asset.type === "image") return asset.url;
	return asset.thumbnailUrl;
}
