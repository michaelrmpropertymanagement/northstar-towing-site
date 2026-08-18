# Minimal static file server for local preview of the NorthStar Towing site.
# No Node/Python on this machine, so this uses .NET's HttpListener.
#   Usage:  powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 8080]

param([int]$Port = 8080)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.svg'  = 'image/svg+xml'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
  '.woff' = 'font/woff'
  '.woff2'= 'font/woff2'
  '.txt'  = 'text/plain; charset=utf-8'
  '.xml'  = 'application/xml; charset=utf-8'
  '.pdf'  = 'application/pdf'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")

try { $listener.Start() }
catch { Write-Error "Could not bind to port $Port. $_"; exit 1 }

Write-Output "NorthStar Towing site serving at http://localhost:$Port/"
Write-Output "Root: $root"
Write-Output "Press Ctrl+C to stop."

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
  } catch { break }

  $req = $ctx.Request
  $res = $ctx.Response

  # Decode and normalise the requested path
  $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/')
  if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html' }
  $rel = $rel -replace '/', '\'

  $path = Join-Path $root $rel

  # Directory request -> index.html inside it
  if (Test-Path -LiteralPath $path -PathType Container) {
    $path = Join-Path $path 'index.html'
  }

  # Allow extension-less URLs like /services
  if (-not (Test-Path -LiteralPath $path) -and (Test-Path -LiteralPath "$path.html")) {
    $path = "$path.html"
  }

  # Keep requests inside the site root
  $full = $null
  try { $full = [System.IO.Path]::GetFullPath($path) } catch { }
  $rootFull = [System.IO.Path]::GetFullPath($root)

  if ($null -eq $full -or -not $full.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
    $res.StatusCode = 403
    $res.Close()
    Write-Output "403 $rel"
    continue
  }

  if (Test-Path -LiteralPath $full -PathType Leaf) {
    try {
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $ext = [System.IO.Path]::GetExtension($full).ToLower()
      $type = $mime[$ext]
      if (-not $type) { $type = 'application/octet-stream' }

      $res.ContentType = $type
      $res.StatusCode = 200
      $res.Headers.Add('Cache-Control', 'no-cache, no-store, must-revalidate')
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      Write-Output "200 $rel"
    } catch {
      $res.StatusCode = 500
      Write-Output "500 $rel"
    }
  } else {
    $body = [System.Text.Encoding]::UTF8.GetBytes(
      '<!doctype html><meta charset="utf-8"><title>404</title>' +
      '<body style="font:16px system-ui;padding:60px;color:#16294D">' +
      '<h1>404 - Not found</h1><p>No file at <code>' + [System.Net.WebUtility]::HtmlEncode($rel) + '</code></p>' +
      '<p><a href="/">Back to the homepage</a></p>')
    $res.StatusCode = 404
    $res.ContentType = 'text/html; charset=utf-8'
    $res.ContentLength64 = $body.Length
    $res.OutputStream.Write($body, 0, $body.Length)
    Write-Output "404 $rel"
  }

  $res.Close()
}

$listener.Stop()
