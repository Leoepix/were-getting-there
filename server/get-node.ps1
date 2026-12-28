# PLAY.bat runs this once if the computer has no Node.js. It puts the official node.exe in runtime\ and changes nothing else.
# To update: change the version, and copy the two win-*.zip sums from https://nodejs.org/dist/<version>/SHASUMS256.txt
$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'
$v='v24.24.0'
$sums=@{
  AMD64='97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
  ARM64='e182bd1026a6811c5ef22d8380dcc0bbb78006f752ee911f830f9b418e0da22f'
}
$zip=$null; $z=$null
try{
  $a=$env:PROCESSOR_ARCHITEW6432; if(-not $a){$a=$env:PROCESSOR_ARCHITECTURE}
  if(-not $sums[$a]){ throw "There is no Node.js for this kind of Windows ($a)." }
  $n="node-$v-win-"+@{AMD64='x64';ARM64='arm64'}[$a]
  $dir=Join-Path (Split-Path $PSScriptRoot) 'runtime'; New-Item -ItemType Directory -Force $dir|Out-Null
  $zip=Join-Path $dir 'node.zip'; $part=Join-Path $dir 'node.part'
  [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing "https://nodejs.org/dist/$v/$n.zip" -OutFile $zip
  if((Get-FileHash $zip -Algorithm SHA256).Hash -ne $sums[$a]){ throw 'The download is damaged.' }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $z=[IO.Compression.ZipFile]::OpenRead($zip)
  foreach($f in 'node.exe','LICENSE'){
    $e=$z.GetEntry("$n/$f"); if(-not $e){ throw "$f is missing from the download." }
    [IO.Compression.ZipFileExtensions]::ExtractToFile($e,$part,$true); Move-Item -Force $part (Join-Path $dir $f)
  }
  Write-Host 'Ready.'
}catch{ Write-Host "Could not set up the game server: $($_.Exception.Message)"; exit 1 }
finally{ if($z){$z.Dispose()}; if($zip -and (Test-Path $zip)){Remove-Item -Force $zip} }
