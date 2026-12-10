# Orbe Música: mostra na Orbe Arena a música que está tocando no Windows (Spotify, YouTube Music, navegador, qualquer app)
# e deixa a Arena pausar/pular. Só responde em http://localhost:8791 (este PC). Feche esta janela para desligar.
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $null = $task.Wait(5000); $task.Result }

$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

$http = New-Object System.Net.HttpListener
$http.Prefixes.Add('http://localhost:8791/')
$http.Start()
Write-Host 'Orbe Música ligado em http://localhost:8791 . Deixe esta janela aberta.'

function Responde($ctx, [byte[]]$corpo, $tipo) {
  $r = $ctx.Response
  $r.Headers.Add('Access-Control-Allow-Origin', '*')
  $r.Headers.Add('Access-Control-Allow-Private-Network', 'true')
  $r.Headers.Add('Access-Control-Allow-Methods', 'GET, OPTIONS')
  $r.Headers.Add('Cache-Control', 'no-store')
  $r.ContentType = $tipo
  $r.ContentLength64 = $corpo.Length
  if ($corpo.Length) { $r.OutputStream.Write($corpo, 0, $corpo.Length) }
  $r.Close()
}

while ($http.IsListening) {
  $ctx = $http.GetContext()
  try {
    if ($ctx.Request.HttpMethod -eq 'OPTIONS') { Responde $ctx ([byte[]]@()) 'text/plain'; continue }
    $s = $mgr.GetCurrentSession()
    $rota = $ctx.Request.Url.AbsolutePath
    if ($rota -eq '/now') {
      $o = @{ ok = $true; tem = $false }
      if ($s) {
        $p = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        $pb = $s.GetPlaybackInfo(); $tl = $s.GetTimelineProperties()
        $tocando = [string]$pb.PlaybackStatus -eq 'Playing'
        $pos = $tl.Position.TotalSeconds
        if ($tocando) { $pos += ([DateTimeOffset]::Now - $tl.LastUpdatedTime).TotalSeconds }
        $fim = $tl.EndTime.TotalSeconds
        if ($fim -gt 0 -and $pos -gt $fim) { $pos = $fim }
        $o = @{ ok = $true; tem = $true; titulo = $p.Title; artista = $p.Artist; album = $p.AlbumTitle; app = $s.SourceAppUserModelId
                tocando = $tocando; pos = [math]::Round($pos, 1); fim = [math]::Round($fim, 1); capa = $false
                aleatorio = [bool]$pb.IsShuffleActive; repetir = "$($pb.AutoRepeatMode)"; pulaPos = [bool]$pb.Controls.IsPlaybackPositionEnabled }
      }
      Responde $ctx ([Text.Encoding]::UTF8.GetBytes(($o | ConvertTo-Json -Compress))) 'application/json; charset=utf-8'
    }
    elseif ($rota -eq '/cmd' -and $s) {
      $a = $ctx.Request.QueryString['a']
      $op = switch ($a) { 'toggle' { $s.TryTogglePlayPauseAsync() } 'next' { $s.TrySkipNextAsync() } 'prev' { $s.TrySkipPreviousAsync() }
        'shuffle' { $s.TryChangeShuffleActiveAsync(-not [bool]$s.GetPlaybackInfo().IsShuffleActive) }
        'repeat' { $m = "$($s.GetPlaybackInfo().AutoRepeatMode)"; $prox = if ($m -eq 'None' -or -not $m) { 2 } elseif ($m -eq 'List') { 1 } else { 0 }; $s.TryChangeAutoRepeatModeAsync($prox) }
        'seek' { $s.TryChangePlaybackPositionAsync([long]([double]$ctx.Request.QueryString['t'] * 10000000)) }
        default { $null } }
      $ok = if ($op) { Await $op ([bool]) } else { $false }
      Responde $ctx ([Text.Encoding]::UTF8.GetBytes("{`"ok`":$("$ok".ToLower())}")) 'application/json'
    }
    else { $ctx.Response.StatusCode = 404; Responde $ctx ([byte[]]@()) 'text/plain' }
  } catch { try { $ctx.Response.StatusCode = 500; Responde $ctx ([Text.Encoding]::UTF8.GetBytes("$_")) 'text/plain' } catch {} }
}
