/** What the service worker (src/service-worker.ts) reports to the speaker view. */
export type SwStatus = {
	type: 'sw-status';
	version: string;
	/** App files (build + static) stored on the device, of `total`. */
	cached: number;
	total: number;
	/** The first few files still missing. */
	missing: string[];
	/** Uploaded media files stored. */
	media: number;
};
