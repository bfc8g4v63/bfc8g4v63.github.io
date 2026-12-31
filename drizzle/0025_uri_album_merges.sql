CREATE TABLE IF NOT EXISTS `uri_album_merges` (
  `source_id` text PRIMARY KEY NOT NULL,
  `target_id` text NOT NULL,
  `merge_id` text NOT NULL,
  `target_body` text NOT NULL,
  `merged_body` text NOT NULL,
  `photo_ids` text NOT NULL,
  `created_at` text NOT NULL
);
