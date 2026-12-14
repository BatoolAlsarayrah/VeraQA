<?php

define(
    "STORAGE_DIRECTORY",
    getenv("VERAQA_STORAGE_DIR")
        ?: dirname(__DIR__, 3) . "/vera-qa-storage"
);