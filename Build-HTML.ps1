[CmdletBinding()]
param([ValidateSet('All','REDLINE','RIME')][string]$Game='All')
$ErrorActionPreference='Stop'
$utf8 = [Text.UTF8Encoding]::new($false)
function Read-GameText([string]$FileName) {
    return [IO.File]::ReadAllText($FileName,$utf8)
}
function Export-ArcadeHtml([string]$Title) {
    $root = Join-Path $PSScriptRoot $Title
    $html = Read-GameText (Join-Path $root 'index.html')
    $images = @{}
    $catalog = @{}
    $mime = @{'.webp'='webp';'.jpg'='jpeg';'.jpeg'='jpeg';'.png'='png';'.avif'='avif'}
    foreach($dir in (Get-ChildItem -LiteralPath (Join-Path $root 'assets') -Directory)) {
        $names = @()
        foreach($file in (Get-ChildItem -LiteralPath $dir.FullName -File | Sort-Object Name)) {
            $type = $mime[$file.Extension.ToLowerInvariant()]
            if(!$type -or $file.Name.StartsWith('.')) { continue }
            $names += $file.Name
            $path = 'assets/'+$dir.Name+'/'+$file.Name
            $images[$path] = 'data:image/'+$type+';base64,'+[Convert]::ToBase64String([IO.File]::ReadAllBytes($file.FullName))
        }
        $catalog[$dir.Name] = $names
    }
    $required = if($Title -eq 'REDLINE') { 'gt','jet','sky','day','cosmos' } else { 'rider','alpine','fir','rock','powder' }
    foreach($key in $required){
        $base = if($key -eq 'rider'){'rider.webp'}else{'default.webp'}
        if(!$images.ContainsKey("assets/$key/$base")){throw "Missing $Title/assets/$key/$base"}
    }
    $data = ConvertTo-Json -InputObject @{stock=$catalog;images=$images} -Depth 6 -Compress
    $inline = 'const bundle='+$data.Replace('<','\u003c')+';const stock=bundle.stock;window.packedAssets=Object.create(null);for(const [path,value] of Object.entries(bundle.images)){const i=path.lastIndexOf("/")+1;window.packedAssets[path.slice(0,i)+encodeURIComponent(path.slice(i))]=value;}'
    $html = $html.Replace('<script src="assets/catalog.js"></script>', '<script>'+$inline+'</script>')
    foreach($js in 'locker.js','game.js'){
        $code = Read-GameText (Join-Path $root $js)
        $html = $html.Replace('<script src="'+$js+'"></script>', '<script>'+$code+'</script>')
    }
    if($Title -eq 'REDLINE'){
        $css = Read-GameText (Join-Path $root 'style.css')
        $html = $html.Replace('<link rel="stylesheet" href="style.css">','<style>'+$css+'</style>')
    }
    if($html -match '<script src=|<link rel="stylesheet"' -or !$html.Contains('window.packedAssets=')){throw "Unresolved source files in $Title"}
    $dest = Join-Path $outDir ($Title+'.html')
    [IO.File]::WriteAllText($dest,$html,$utf8)
    Write-Host "OK  $dest  ($($images.Count) images)"
}
$outDir = Join-Path $PSScriptRoot 'output'
[void][IO.Directory]::CreateDirectory($outDir)
foreach($title in 'REDLINE','RIME'){
    if($Game -eq 'All' -or $Game -eq $title){Export-ArcadeHtml $title}
}
