Add-Type -AssemblyName System.Drawing
$iconRoot = Join-Path $PSScriptRoot '..\build'
[IO.Directory]::CreateDirectory($iconRoot) | Out-Null
$bitmap = New-Object Drawing.Bitmap 1024,1024
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([Drawing.Color]::Transparent)
$graphics.ScaleTransform(4,4)
$blue = New-Object Drawing.SolidBrush ([Drawing.ColorTranslator]::FromHtml('#2563eb'))
$background = New-Object Drawing.Drawing2D.GraphicsPath
$background.AddArc(12,12,126,126,180,90)
$background.AddArc(118,12,126,126,270,90)
$background.AddArc(118,118,126,126,0,90)
$background.AddArc(12,118,126,126,90,90)
$background.CloseFigure()
$graphics.FillPath($blue,$background)
$monogram = New-Object Drawing.Drawing2D.GraphicsPath
$monogram.FillMode = [Drawing.Drawing2D.FillMode]::Alternate
$monogram.StartFigure()
$monogram.AddLine(80,54,129,54)
$monogram.AddBezier(129,54,160,54,178,71,178,96)
$monogram.AddBezier(178,96,178,109,172,119,160,125)
$monogram.AddBezier(160,125,178,131,188,143,188,160)
$monogram.AddBezier(188,160,188,187,167,202,135,202)
$monogram.AddLine(135,202,80,202)
$monogram.AddBezier(80,202,75.6,202,72,198.4,72,194)
$monogram.AddLine(72,194,72,62)
$monogram.AddBezier(72,62,72,57.6,75.6,54,80,54)
$monogram.CloseFigure()
$monogram.StartFigure()
$monogram.AddLine(102,82,102,113)
$monogram.AddLine(102,113,126,113)
$monogram.AddBezier(126,113,140,113,148,108,148,98)
$monogram.AddBezier(148,98,148,87,140,82,126,82)
$monogram.AddLine(126,82,102,82)
$monogram.CloseFigure()
$monogram.StartFigure()
$monogram.AddLine(102,139,102,176)
$monogram.AddLine(102,176,133,176)
$monogram.AddBezier(133,176,149,176,158,170,158,158)
$monogram.AddBezier(158,158,158,146,149,139,133,139)
$monogram.AddLine(133,139,102,139)
$monogram.CloseFigure()
$graphics.FillPath([Drawing.Brushes]::White,$monogram)
$bitmap.Save((Join-Path $iconRoot 'icon.png'),[Drawing.Imaging.ImageFormat]::Png)
$sizes = @(16,24,32,48,64,128,256)
$frames = @()
foreach ($size in $sizes) {
  $frame = New-Object Drawing.Bitmap $size,$size
  $canvas = [Drawing.Graphics]::FromImage($frame)
  $canvas.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $canvas.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $canvas.DrawImage($bitmap,0,0,$size,$size)
  $stream = New-Object IO.MemoryStream
  $frame.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
  $frames += ,$stream.ToArray()
  if ($size -eq 256) { [IO.File]::WriteAllBytes((Join-Path $iconRoot 'logo-preview.png'), $stream.ToArray()) }
  $stream.Dispose(); $canvas.Dispose(); $frame.Dispose()
}
$writer = New-Object IO.BinaryWriter ([IO.File]::Create((Join-Path $iconRoot 'icon.ico')))
$writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i=0; $i -lt $sizes.Count; $i++) {
  $dimension = if ($sizes[$i] -eq 256) {0} else {$sizes[$i]}
  $writer.Write([byte]$dimension); $writer.Write([byte]$dimension)
  $writer.Write([byte]0); $writer.Write([byte]0)
  $writer.Write([uint16]1); $writer.Write([uint16]32)
  $writer.Write([uint32]$frames[$i].Length); $writer.Write([uint32]$offset)
  $offset += $frames[$i].Length
}
foreach ($frameBytes in $frames) { $writer.Write([byte[]]$frameBytes) }
$writer.Dispose(); $background.Dispose(); $monogram.Dispose(); $blue.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
