-- Safe, repeatable migration: preserves existing image/png and image/jpeg values.
ALTER TABLE defect_attachments
    MODIFY COLUMN mime_type ENUM(
        'image/png',
        'image/jpeg',
        'video/mp4',
        'video/webm'
    ) NOT NULL;
