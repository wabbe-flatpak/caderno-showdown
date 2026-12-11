# Orbe Música: mostra na Orbe Arena a música que está tocando no Windows (Spotify, YouTube Music, navegador, qualquer app)
# e deixa a Arena pausar/pular. Só responde em http://localhost:8791 (este PC). Feche esta janela para desligar.
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $null = $task.Wait(5000); $task.Result }

# volume do app que está tocando (mixer do Windows, por programa): Core Audio via C#
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices; using System.Diagnostics; using System.Collections.Generic;
namespace OrbeVol {
 [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator {}
 [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IMMDeviceEnumerator { int NotImpl1(); [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice dev); }
 [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IMMDevice { [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
 [Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IAudioSessionManager2 { int NotImpl1(); int NotImpl2(); [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator e); }
 [Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IAudioSessionEnumerator { [PreserveSig] int GetCount(out int n); [PreserveSig] int GetSession(int i, out IAudioSessionControl2 s); }
 [Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IAudioSessionControl2 { int N0(); int N1(); int N2(); int N3(); int N4(); int N5(); int N6(); int N7(); int N8(); int N9(); int N10(); [PreserveSig] int GetProcessId(out uint pid); }
 [Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface ISimpleAudioVolume { [PreserveSig] int SetMasterVolume(float v, ref Guid ctx); [PreserveSig] int GetMasterVolume(out float v); [PreserveSig] int SetMute(bool m, ref Guid ctx); [PreserveSig] int GetMute(out bool m); }
 public static class V {
  static string Chave(string app) { if (app == null) return ""; string a = app.ToLower(); int i = a.IndexOf('!'); if (i >= 0) a = a.Substring(0, i); i = a.LastIndexOf('\\'); if (i >= 0) a = a.Substring(i + 1); if (a.EndsWith(".exe")) a = a.Substring(0, a.Length - 4); return a; }
  static List<ISimpleAudioVolume> Acha(string app) {
   List<ISimpleAudioVolume> r = new List<ISimpleAudioVolume>(); string k = Chave(app); if (k.Length == 0) return r;
   IMMDeviceEnumerator en = (IMMDeviceEnumerator)(new MMDeviceEnumerator()); IMMDevice dev; if (en.GetDefaultAudioEndpoint(0, 1, out dev) != 0) return r;
   Guid iid = typeof(IAudioSessionManager2).GUID; object o; if (dev.Activate(ref iid, 23, IntPtr.Zero, out o) != 0) return r;
   IAudioSessionEnumerator se; ((IAudioSessionManager2)o).GetSessionEnumerator(out se); int n; se.GetCount(out n);
   for (int j = 0; j < n; j++) { IAudioSessionControl2 c; se.GetSession(j, out c); uint pid; c.GetProcessId(out pid); if (pid == 0) continue;
    string nome = ""; try { nome = Process.GetProcessById((int)pid).ProcessName.ToLower(); } catch { continue; }
    if (nome == k || nome.StartsWith(k) || k.StartsWith(nome)) r.Add((ISimpleAudioVolume)c); }
   return r; }
  public static int Get(string app) { List<ISimpleAudioVolume> l = Acha(app); if (l.Count == 0) return -1; float v; l[0].GetMasterVolume(out v); return (int)Math.Round(v * 100); }
  public static bool Set(string app, int pct) { List<ISimpleAudioVolume> l = Acha(app); Guid g = Guid.Empty; float v = Math.Max(0, Math.Min(100, pct)) / 100f; foreach (ISimpleAudioVolume x in l) x.SetMasterVolume(v, ref g); return l.Count > 0; }
 }
}
"@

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
                aleatorio = [bool]$pb.IsShuffleActive; vol = $(try { [OrbeVol.V]::Get($s.SourceAppUserModelId) } catch { -1 }); repetir = "$($pb.AutoRepeatMode)"; pulaPos = [bool]$pb.Controls.IsPlaybackPositionEnabled }
      }
      Responde $ctx ([Text.Encoding]::UTF8.GetBytes(($o | ConvertTo-Json -Compress))) 'application/json; charset=utf-8'
    }
    elseif ($rota -eq '/cmd' -and $s) {
      $a = $ctx.Request.QueryString['a']
      $op = switch ($a) { 'toggle' { $s.TryTogglePlayPauseAsync() } 'next' { $s.TrySkipNextAsync() } 'prev' { $s.TrySkipPreviousAsync() }
        'shuffle' { $s.TryChangeShuffleActiveAsync(-not [bool]$s.GetPlaybackInfo().IsShuffleActive) }
        'repeat' { $m = "$($s.GetPlaybackInfo().AutoRepeatMode)"; $prox = if ($m -eq 'None' -or -not $m) { 2 } elseif ($m -eq 'List') { 1 } else { 0 }; $s.TryChangeAutoRepeatModeAsync($prox) }
        'vol' { $null = [OrbeVol.V]::Set($s.SourceAppUserModelId, [int]$ctx.Request.QueryString['v']); $null }
        'seek' { $s.TryChangePlaybackPositionAsync([long]([double]$ctx.Request.QueryString['t'] * 10000000)) }
        default { $null } }
      $ok = if ($op) { Await $op ([bool]) } elseif ($a -eq 'vol') { $true } else { $false }
      Responde $ctx ([Text.Encoding]::UTF8.GetBytes("{`"ok`":$("$ok".ToLower())}")) 'application/json'
    }
    else { $ctx.Response.StatusCode = 404; Responde $ctx ([byte[]]@()) 'text/plain' }
  } catch { try { $ctx.Response.StatusCode = 500; Responde $ctx ([Text.Encoding]::UTF8.GetBytes("$_")) 'text/plain' } catch {} }
}
