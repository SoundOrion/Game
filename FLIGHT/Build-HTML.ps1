[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$utf8 = [System.Text.UTF8Encoding]::new($false)
$sourceDir = Join-Path $PSScriptRoot 'src'
$destDir = Join-Path $PSScriptRoot 'output'
[void][IO.Directory]::CreateDirectory($destDir)
$html = [IO.File]::ReadAllText((Join-Path $sourceDir 'index.html'), $utf8)
$js = [IO.File]::ReadAllText((Join-Path $sourceDir 'ride.js'), $utf8)
foreach ($name in @('tokyo.webp','worlds.webp')) {
    $bytes = [IO.File]::ReadAllBytes((Join-Path $sourceDir $name))
    $value = 'data:image/webp;base64,' + [Convert]::ToBase64String($bytes)
    if (!$js.Contains("'$name'")) { throw "Image reference missing: $name" }
    $js = $js.Replace("'$name'", "'" + $value + "'")
}
$cssTag = '<link rel="stylesheet" href="style.css">'
if (!$html.Contains($cssTag)) { throw 'style.css tag not found' }
$css = [IO.File]::ReadAllText((Join-Path $sourceDir 'style.css'), $utf8)
$html = $html.Replace($cssTag, '<style>' + $css + '</style>')
$dataDir = Join-Path $PSScriptRoot 'data'
[void][IO.Directory]::CreateDirectory($dataDir)
$items = @(Get-ChildItem -LiteralPath $dataDir -File | Where-Object {
    $_.Extension -in @('.csv','.txt','.tsv')
} | Sort-Object Name | ForEach-Object {
    if ($_.Length -gt 2000000) { throw "File exceeds 2 MB: $($_.Name)" }
    $label = [Convert]::ToBase64String($utf8.GetBytes($_.Name))
    $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    Write-Host "Embedding $($_.Name)"
    '["' + $label + '","' + $data + '"]'
})
$marker = '/*PACK_DATA*/[]'
if (!$js.Contains($marker)) { throw 'Data marker missing' }
$js = $js.Replace($marker, ('[' + ($items -join ',') + ']'))
Write-Host "Embedded files: $($items.Count)"
$images = @(foreach ($kind in @('scenery','vehicle')) {
    $folder = Join-Path (Join-Path $PSScriptRoot 'assets') $kind
    [void][IO.Directory]::CreateDirectory($folder)
    Get-ChildItem -LiteralPath $folder -File | Sort-Object Name | ForEach-Object {
        $ext = $_.Extension.TrimStart('.').ToLowerInvariant()
        if ($ext -in @('webp','png','jpg','jpeg')) {
            if ($ext -eq 'jpg') { $ext = 'jpeg' }
            $label = [Convert]::ToBase64String($utf8.GetBytes($_.Name))
            $body = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
            Write-Host "Embedding $kind / $($_.Name)"
            '["' + $kind + '","' + $label + '","data:image/' + $ext + ';base64,' + $body + '"]'
        }
    }
})
if (!$js.Contains('/*IMAGES*/[]')) { throw 'Image marker missing' }
$js = $js.Replace('/*IMAGES*/[]', ('[' + ($images -join ',') + ']'))
Write-Host "Embedded images: $($images.Count)"
$tag = '<script src="ride.js"></script>'
if (!$html.Contains($tag)) { throw 'ride.js tag not found' }
$html = $html.Replace($tag, '<script>' + $js + '</script>')
$dest = Join-Path $destDir 'index.html'
[IO.File]::WriteAllText($dest, $html, $utf8)
Write-Host "Created $dest"
