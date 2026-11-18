CREATE TABLE "blob_uploads" (
	"sha256" text NOT NULL,
	"by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blob_uploads_sha256_by_pk" PRIMARY KEY("sha256","by")
);
--> statement-breakpoint
INSERT INTO "blob_uploads" ("sha256", "by", "created_at") SELECT "sha256", "created_by", "created_at" FROM "blobs" WHERE "created_by" IS NOT NULL ON CONFLICT DO NOTHING;
