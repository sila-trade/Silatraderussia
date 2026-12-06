-- a file of goods of the Union from another member state crosses no customs border: it has no customs post (QA CW-06)
ALTER TABLE "shipments" ALTER COLUMN "post" DROP NOT NULL;
