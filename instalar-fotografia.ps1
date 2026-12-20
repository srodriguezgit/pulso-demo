# Run in PowerShell from PULSO. Downloads CC0 reference photography locally.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Path assets -Force | Out-Null
$items = @(
    @{key='ruido';file='ruido-photo.jpg';url='https://upload.wikimedia.org/wikipedia/commons/b/bb/Concert_crowd_%28Unsplash%29.jpg';source='https://commons.wikimedia.org/wiki/File:Concert_crowd_(Unsplash).jpg';author='Hannah Rodrigo';alt='Publico de espaldas ante luces de un recital'},
    @{key='nudo';file='nudo-photo.jpg';url='https://upload.wikimedia.org/wikipedia/commons/c/c4/Roasted_coffee_beans_%28Unsplash%29.jpg';source='https://commons.wikimedia.org/wiki/File:Roasted_coffee_beans_(Unsplash).jpg';author='Daniel Ruswick';alt='Granos de cafe tostado sobre madera'},
    @{key='trama';file='trama-photo.jpg';url='https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Concrete_car_park_%2851486365671%29.jpg/1280px-Concrete_car_park_%2851486365671%29.jpg';source='https://commons.wikimedia.org/wiki/File:Concrete_car_park_(51486365671).jpg';author='Alex Liivet';alt='Fachada de hormigon con columnas verticales repetidas'}
)
$manifest = @{}
foreach ($item in $items) {
    $webpFile = "$($item.key)-photo.webp"
    if (Test-Path (Join-Path assets $webpFile)) {
        $manifest[$item.key] = @{file=$webpFile;source=$item.source;author=$item.author;alt=$item.alt}
        Write-Host "OK: $($item.key) (WebP local)"
        continue
    }
    $dest = Join-Path assets $item.file
    $temp = "$dest.part"
    try {
        if (!(Test-Path $dest)) {
            Invoke-WebRequest -Uri $item.url -OutFile $temp -UserAgent 'PulsoStudio/1.0 (local educational demo)' -TimeoutSec 60 -UseBasicParsing
            Add-Type -AssemblyName System.Drawing
            $img = [System.Drawing.Image]::FromFile((Resolve-Path $temp).Path)
            try {
                $scale = [Math]::Min([double]1, 1600 / [Math]::Max($img.Width, $img.Height))
                $w = [Math]::Max(1, [int]($img.Width * $scale)); $h = [Math]::Max(1, [int]($img.Height * $scale))
                $bitmap = New-Object System.Drawing.Bitmap($w, $h)
                try {
                    $g = [System.Drawing.Graphics]::FromImage($bitmap)
                    try { $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic; $g.DrawImage($img, 0, 0, $w, $h) } finally { $g.Dispose() }
                    $bitmap.Save((Join-Path (Get-Location).Path $dest), [System.Drawing.Imaging.ImageFormat]::Jpeg)
                } finally { $bitmap.Dispose() }
            } finally { $img.Dispose() }
        }
        $manifest[$item.key] = @{file=$item.file;source=$item.source;author=$item.author;alt=$item.alt}
        Write-Host "OK: $($item.key)"
    } catch { Write-Warning "No se pudo importar $($item.key): $($_.Exception.Message)" }
    finally { if(Test-Path $temp){Remove-Item $temp -Force} }
}
$json = $manifest | ConvertTo-Json -Depth 4
Set-Content -Path photo-manifest.js -Value "window.PULSO_PHOTOS = $json;" -Encoding UTF8
Write-Host "Fotografias locales importadas: $($manifest.Count)/3."
