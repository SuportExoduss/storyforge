param([string]$Dir, [string]$Out, [string]$Filter = '*.jpeg', [int]$Cols = 4)
Add-Type -AssemblyName System.Drawing
$files = Get-ChildItem $Dir -Filter $Filter | Sort-Object Name
$w = 480; $h = 270
$rows = [math]::Ceiling($files.Count / $Cols)
$sheet = [System.Drawing.Bitmap]::new($Cols * $w, [int]($rows * $h))
$g = [System.Drawing.Graphics]::FromImage($sheet)
$font = [System.Drawing.Font]::new('Segoe UI', 11, [System.Drawing.FontStyle]::Bold)
for ($i = 0; $i -lt $files.Count; $i++) {
  $img = [System.Drawing.Image]::FromFile($files[$i].FullName)
  $x = ($i % $Cols) * $w; $y = [math]::Floor($i / $Cols) * $h
  $g.DrawImage($img, $x, [int]$y, $w, $h)
  $g.FillRectangle([System.Drawing.Brushes]::Black, $x + $w - 92, [int]$y, 92, 20)
  $g.DrawString($files[$i].BaseName, $font, [System.Drawing.Brushes]::Yellow, $x + $w - 91, [int]$y)
  $g.DrawRectangle([System.Drawing.Pens]::Magenta, $x, [int]$y, $w - 1, $h - 1)
  $img.Dispose()
}
$g.Dispose()
$sheet.Save($Out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
$sheet.Dispose()
