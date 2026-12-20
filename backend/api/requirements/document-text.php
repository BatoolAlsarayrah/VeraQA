<?php

/**
 * Extract text pages from supported SRS uploads for the WF-01 analysis webhook.
 * PDF extraction uses Poppler; DOCX extraction reads word/document.xml with unzip.
 */
function srs_command_output(array $command, &$exitCode = null)
{
    $process = proc_open(
        $command,
        [
            0 => ["pipe", "r"],
            1 => ["pipe", "w"],
            2 => ["pipe", "w"]
        ],
        $pipes
    );

    if (!is_resource($process)) {
        throw new RuntimeException("Could not start the document text extractor.");
    }

    fclose($pipes[0]);
    $stdout = stream_get_contents($pipes[1]);
    fclose($pipes[1]);
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[2]);
    $exitCode = proc_close($process);

    if ($exitCode !== 0) {
        throw new RuntimeException("Document text extraction failed: " . trim((string)$stderr));
    }

    return (string)$stdout;
}

function extract_srs_document_pages($path, $extension)
{
    $extension = strtolower((string)$extension);

    if ($extension === "pdf") {
        $exitCode = 0;
        $text = srs_command_output(["pdftotext", "-layout", "-enc", "UTF-8", $path, "-"], $exitCode);
        $pages = [];
        foreach (explode("\f", $text) as $index => $pageText) {
            $pageText = trim($pageText);
            if ($pageText === "") continue;
            $pages[] = ["page" => $index + 1, "text" => $pageText];
        }
    } elseif ($extension === "docx") {
        $exitCode = 0;
        $xml = srs_command_output(["unzip", "-p", $path, "word/document.xml"], $exitCode);
        $paragraphMatches = [];
        preg_match_all('/<w:p\b[^>]*>(.*?)<\/w:p>/s', $xml, $paragraphMatches);
        $paragraphs = [];
        foreach ($paragraphMatches[1] ?? [] as $paragraphXml) {
            $textMatches = [];
            preg_match_all('/<w:t\b[^>]*>(.*?)<\/w:t>/s', $paragraphXml, $textMatches);
            $parts = array_map(
                fn($part) => html_entity_decode($part, ENT_QUOTES | ENT_XML1, "UTF-8"),
                $textMatches[1] ?? []
            );
            $line = trim(implode("", $parts));
            if ($line !== "") $paragraphs[] = $line;
        }
        $text = implode("\n", $paragraphs);
        $pages = $text === "" ? [] : [["page" => 1, "text" => $text]];
    } elseif ($extension === "txt") {
        $text = file_get_contents($path);
        if (!is_string($text)) {
            throw new RuntimeException("The TXT document could not be read.");
        }
        if (!mb_check_encoding($text, "UTF-8")) {
            $text = mb_convert_encoding($text, "UTF-8");
        }
        $text = trim($text);
        $pages = $text === "" ? [] : [["page" => 1, "text" => $text]];
    } else {
        throw new RuntimeException("Unsupported SRS file type.");
    }

    if (count($pages) === 0) {
        throw new RuntimeException("No readable text was found in the uploaded file.");
    }

    return $pages;
}
