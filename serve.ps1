# Tiny local dev server (localhost only). Serves this folder; POST /save/<name> writes into js/ (names restricted).
param([int]$Port=8123)
$root=$PSScriptRoot
$l=New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/"); $l.Start()
Write-Host "Serving $root on http://localhost:$Port/"
$mime=@{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.json'='application/json';'.css'='text/css';'.png'='image/png';'.jpg'='image/jpeg';'.mp4'='video/mp4';'.mp3'='audio/mpeg'}
while($l.IsListening){
  $c=$l.GetContext(); $rq=$c.Request; $rs=$c.Response
  try{
    $p=[Uri]::UnescapeDataString($rq.Url.AbsolutePath)
    if($rq.HttpMethod -eq 'POST' -and $p -match '^/save/([a-z0-9_-]+\.(js|png|jpg|txt))$'){
      $dir= if($Matches[2] -eq 'js'){'js'}else{'shots'}
      New-Item -ItemType Directory -Force (Join-Path $root $dir)|Out-Null
      $f=[IO.File]::Create((Join-Path (Join-Path $root $dir) $Matches[1])); $rq.InputStream.CopyTo($f); $f.Close()
      $b=[Text.Encoding]::UTF8.GetBytes('ok')
    } else {
      if($p -eq '/'){$p='/index.html'}
      $full=[IO.Path]::GetFullPath((Join-Path $root $p.TrimStart('/')))
      if(-not $full.StartsWith($root) -or -not [IO.File]::Exists($full)){ $rs.StatusCode=404; $b=[Text.Encoding]::UTF8.GetBytes('404') }
      else { $b=[IO.File]::ReadAllBytes($full); $m=$mime[[IO.Path]::GetExtension($full)]; if($m){$rs.ContentType=$m}; $rs.Headers.Add('Cache-Control','no-store') }
    }
    $rs.ContentLength64=$b.Length; $rs.OutputStream.Write($b,0,$b.Length)
  }catch{ Write-Host "ERR $_" } finally { try{$rs.Close()}catch{} }
}
