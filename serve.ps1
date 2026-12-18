$root = $PSScriptRoot
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, 4173)
$listener.Start()

$ip = Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.InterfaceAlias -notmatch 'Loopback' -and $_.IPAddress -notmatch '^169\.254' } |
  Select-Object -First 1 -ExpandProperty IPAddress

Write-Host "ElSöz sunucusu baslatildi"
Write-Host "Telefon adresi: http://${ip}:4173"

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    $stream = $client.GetStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $requestLine = $reader.ReadLine()

    while (($line = $reader.ReadLine()) -ne "") {
      if ($null -eq $line) { break }
    }

    $relative = "/"
    if ($requestLine -match '^GET\s+([^\s]+)') {
      $relative = [Uri]::UnescapeDataString($Matches[1].Split("?")[0])
    }
    if ($relative -eq "/") { $relative = "/index.html" }
    $relative = $relative.TrimStart("/")
    $path = [System.IO.Path]::GetFullPath((Join-Path $root $relative))

    if (-not $path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
      $status = "403 Forbidden"
      $bytes = [Text.Encoding]::UTF8.GetBytes("Forbidden")
      $contentType = "text/plain"
    } elseif (-not (Test-Path $path -PathType Leaf)) {
      $status = "404 Not Found"
      $bytes = [Text.Encoding]::UTF8.GetBytes("Not Found")
      $contentType = "text/plain"
    } else {
      $status = "200 OK"
      $bytes = [System.IO.File]::ReadAllBytes($path)
      $contentType = switch ([System.IO.Path]::GetExtension($path).ToLowerInvariant()) {
        ".html" { "text/html; charset=utf-8" }
        ".css" { "text/css; charset=utf-8" }
        ".js" { "text/javascript; charset=utf-8" }
        ".json" { "application/json" }
        ".webmanifest" { "application/manifest+json" }
        ".svg" { "image/svg+xml" }
        default { "application/octet-stream" }
      }
    }

    $header = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
    $headerBytes = [Text.Encoding]::ASCII.GetBytes($header)
    $stream.Write($headerBytes, 0, $headerBytes.Length)
    $stream.Write($bytes, 0, $bytes.Length)
    $reader.Dispose()
    $stream.Dispose()
    $client.Dispose()
  }
} finally {
  $listener.Stop()
}
