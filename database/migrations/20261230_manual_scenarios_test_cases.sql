ALTER TABLE scenarios
    MODIFY origin ENUM('ai', 'person') NOT NULL DEFAULT 'ai';

ALTER TABLE test_cases
    MODIFY origin ENUM('ai', 'person') NOT NULL DEFAULT 'ai';
