# Faz o Orbe Música ligar sozinho quando o Windows inicia (atalho na pasta Inicializar, janela escondida).
# Para desfazer: apague "Orbe Musica.lnk" da pasta que abre com Win+R -> shell:startup
$ps1 = Join-Path $PSScriptRoot 'orbe-musica.ps1'
$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'Orbe Musica.lnk'
$sh = New-Object -ComObject WScript.Shell
$a = $sh.CreateShortcut($lnk)
$a.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
$a.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$ps1`""
$a.WorkingDirectory = $PSScriptRoot
$a.WindowStyle = 7
$a.Description = 'Orbe Música: mostra na Orbe Arena a música que toca no PC'
$a.Save()
Write-Host "Atalho criado: $lnk"

# Link orbe-musica:// : o site liga o Orbe Música com um clique, sem abrir pasta nenhuma.
$cls = 'HKCU:\Software\Classes\orbe-musica'
New-Item -Path "$cls\shell\open\command" -Force | Out-Null
Set-ItemProperty -Path $cls -Name '(default)' -Value 'URL:Orbe Musica'
Set-ItemProperty -Path $cls -Name 'URL Protocol' -Value ''
Set-ItemProperty -Path "$cls\shell\open\command" -Name '(default)' -Value "`"$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe`" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$ps1`""
Write-Host "Link orbe-musica:// registrado"
