CREATE TABLE "region" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	CONSTRAINT "region_name_unique" UNIQUE("name"),
	CONSTRAINT "region_code_unique" UNIQUE("code")
);
