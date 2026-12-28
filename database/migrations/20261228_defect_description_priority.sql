ALTER TABLE defects
    ADD COLUMN description TEXT NULL AFTER title;

UPDATE defects
SET description = CASE
    WHEN actual <> '' THEN actual
    ELSE title
END
WHERE description IS NULL OR description = '';

ALTER TABLE defects
    MODIFY COLUMN description TEXT NOT NULL;

ALTER TABLE defects
    ADD COLUMN priority ENUM('critical', 'high', 'medium', 'low') NOT NULL DEFAULT 'medium' AFTER severity;
