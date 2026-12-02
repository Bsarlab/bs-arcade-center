# =====================================================================
#  Kickoff du midi - agent PC
#  Tourne en arrière-plan (lancé au démarrage de Windows).
#  1. Écoute Rocket League via son API Stats (TCP 127.0.0.1:49123, sinon WebSocket 49124).
#  2. À la fin de chaque match, garde le score et les stats de chaque
#     joueur dans %APPDATA%\KickoffDuMidi\matchs.json.
#  3. Sert ces matchs à la page Kickoff sur http://localhost:49125/matchs
#     (uniquement sur ce PC, rien ne sort sur le réseau).
#  État de l'agent : ouvrir http://localhost:49125/etat dans le navigateur.
# =====================================================================
$ErrorActionPreference = 'Continue'
$PortJeu   = 49124   # WebPort du fichier TAStatsAPI.ini (secours)
$PortTcp   = 49123   # Port du fichier TAStatsAPI.ini (canal principal)
$PortAgent = 49125   # port lu par la page Kickoff
$MaxMatchs = 500

# --- Une seule copie de l'agent à la fois
$mutex = New-Object System.Threading.Mutex($false, 'Local\KickoffDuMidiAgent')
if (-not $mutex.WaitOne(0)) { exit }

$Dossier = Join-Path $env:APPDATA 'KickoffDuMidi'
New-Item -ItemType Directory -Force -Path $Dossier | Out-Null
$Fichier = Join-Path $Dossier 'matchs.json'
$FichierSauvegarde = Join-Path $Dossier 'sauvegarde.json'   # copie de la page Kickoff (joueurs + historique)
$FichierRangs = Join-Path $Dossier 'rangs.json'             # ranks vérifiés sur RL Tracker
$Journal = Join-Path $Dossier 'agent.log'
$Utf8 = New-Object System.Text.UTF8Encoding($false)

function Log([string]$texte) {
  try {
    $ligne = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $texte + "`r`n"
    [System.IO.File]::AppendAllText($Journal, $ligne, $Utf8)
    if ((Get-Item $Journal).Length -gt 512KB) { Remove-Item $Journal -Force }
  } catch {}
}

# --- Découpe le flux TCP du jeu en messages JSON complets
Add-Type -TypeDefinition @'
using System; using System.Text; using System.Collections.Generic;
public class KickoffJson {
  StringBuilder sb = new StringBuilder(); int depth = 0; bool str = false, esc = false;
  public void Reset() { sb.Clear(); depth = 0; str = false; esc = false; }
  public List<string> Push(string chunk) {
    var res = new List<string>();
    foreach (char ch in chunk) {
      if (depth == 0 && ch != '{') continue;
      sb.Append(ch);
      if (str) { if (esc) esc = false; else if (ch == '\\') esc = true; else if (ch == '"') str = false; continue; }
      if (ch == '"') str = true;
      else if (ch == '{') depth++;
      else if (ch == '}') { depth--; if (depth == 0) { res.Add(sb.ToString()); sb.Clear(); } }
    }
    if (sb.Length > 4000000) Reset();
    return res;
  }
}
'@

# --- Historique
$Historique = New-Object System.Collections.ArrayList
if (Test-Path $Fichier) {
  try {
    $lus = [System.IO.File]::ReadAllText($Fichier, $Utf8) | ConvertFrom-Json
    foreach ($m in @($lus)) { if ($m) { [void]$Historique.Add($m) } }
  } catch { Log "Lecture de matchs.json impossible : $_" }
}
function Sauver {
  try {
    $json = ConvertTo-Json -InputObject @($Historique.ToArray()) -Depth 6 -Compress
    if (-not $json) { $json = '[]' }
    $tmp = $Fichier + '.tmp'
    [System.IO.File]::WriteAllText($tmp, $json, $Utf8)
    Move-Item -Force $tmp $Fichier
  } catch { Log "Sauvegarde impossible : $_" }
}
function HistoriqueJson {
  if ($Historique.Count -eq 0) { return '[]' }
  $json = ConvertTo-Json -InputObject @($Historique.ToArray()) -Depth 6 -Compress
  if (-not $json.StartsWith('[')) { $json = '[' + $json + ']' }
  return $json
}

# --- État du match en cours
$script:Jeu = 'deconnecte'
$script:Partie = $null
$script:Joueurs = @()
$script:Guid = ''
$script:DerniereFin = [DateTime]::MinValue
$script:Buts = New-Object System.Collections.ArrayList
$script:Duree = 0
$script:Ralenti = $false
$script:DernierBut = [DateTime]::MinValue
function NouveauMatch([string]$g) { $script:Guid = $g; $script:Buts.Clear(); $script:Duree = 0 }

function Nombre($v) { if ($null -eq $v) { return 0 } try { return [int]$v } catch { return 0 } }

function Enregistrer($fin) {
  $g = $script:Partie
  if (-not $g) { return }
  if (([DateTime]::Now - $script:DerniereFin).TotalSeconds -lt 15) { return }
  $guid = [string]$fin.MatchGuid
  if (-not $guid) { $guid = $script:Guid }
  if ($guid) { foreach ($m in $Historique) { if ($m.guid -eq $guid) { return } } }
  $sb = 0; $so = 0
  foreach ($t in @($g.Teams)) {
    if ((Nombre $t.TeamNum) -eq 0) { $sb = Nombre $t.Score } elseif ((Nombre $t.TeamNum) -eq 1) { $so = Nombre $t.Score }
  }
  if ($sb -eq $so) { return }
  $liste = @()
  foreach ($p in @($script:Joueurs)) {
    if (-not $p) { continue }
    $liste += [ordered]@{
      nom = [string]$p.Name; equipe = Nombre $p.TeamNum; score = Nombre $p.Score; buts = Nombre $p.Goals
      tirs = Nombre $p.Shots; passes = Nombre $p.Assists; arrets = Nombre $p.Saves; demos = Nombre $p.Demos
    }
  }
  $playlist = $null
  if ($null -ne $g.PlaylistId) { $playlist = Nombre $g.PlaylistId }
  $m = [pscustomobject][ordered]@{
    guid = $guid; t = [DateTimeOffset]::Now.ToUnixTimeMilliseconds(); playlist = $playlist
    arene = [string]$g.Arena; sb = $sb; so = $so; prolongation = [bool]$g.bOvertime; joueurs = $liste; buts = @($script:Buts.ToArray())
  }
  $Historique.Insert(0, $m)
  while ($Historique.Count -gt $MaxMatchs) { $Historique.RemoveAt($Historique.Count - 1) }
  $script:DerniereFin = [DateTime]::Now
  $script:Buts.Clear()
  Sauver
  Log ("Match enregistré : $sb-$so (mode $playlist, " + $liste.Count + ' joueurs)')
}

function Traiter([string]$texte) {
  try { $msg = $texte | ConvertFrom-Json } catch { return }
  if (-not $msg) { return }
  $d = $msg.Data
  if ($d -is [string]) { try { $d = $d | ConvertFrom-Json } catch {} }
  switch ([string]$msg.Event) {
    'UpdateState' {
      if ($d.Game) {
        if ($d.Game.bReplay) { $script:Ralenti = $true; return }
        $script:Ralenti = $false
        $script:Partie = $d.Game
        if (-not $d.Game.bOvertime) { $ts = Nombre $d.Game.TimeSeconds; if ($ts -gt $script:Duree) { $script:Duree = $ts } }
      }
      if ($d.Players) { $script:Joueurs = @($d.Players) }
      if ($d.MatchGuid) {
        if ($script:Guid -and [string]$d.MatchGuid -ne $script:Guid) { NouveauMatch ([string]$d.MatchGuid) } else { $script:Guid = [string]$d.MatchGuid }
      }
      $script:Jeu = 'en-match'
    }
    'MatchCreated'     { if ($d.MatchGuid -and [string]$d.MatchGuid -ne $script:Guid) { NouveauMatch ([string]$d.MatchGuid) }; $script:Jeu = 'en-match' }
    'MatchInitialized' { if ($d.MatchGuid -and [string]$d.MatchGuid -ne $script:Guid) { NouveauMatch ([string]$d.MatchGuid) }; $script:Jeu = 'en-match' }
    'GoalScored' {
      $nom = ''; if ($d.Scorer) { $nom = ([string]$d.Scorer.Name).Trim() }
      if ($script:Ralenti -or -not $nom) { return }
      $equipe = Nombre $d.Scorer.TeamNum
      $g = $script:Partie; $prol = $false; $sec = 0
      if ($g) { $prol = [bool]$g.bOvertime; $ts = Nombre $g.TimeSeconds
        if ($prol) { $sec = $ts } else { $du = $script:Duree; if ($du -le 0) { $du = 300 }; $sec = [Math]::Max(0, $du - $ts) } }
      if ($script:Buts.Count -gt 0) { $dernier = $script:Buts[$script:Buts.Count - 1]
        if ($dernier.nom -eq $nom -and $dernier.equipe -eq $equipe -and ([DateTime]::Now - $script:DernierBut).TotalSeconds -lt 10) { return } }
      $passe = ''; if ($d.Assister) { $passe = ([string]$d.Assister.Name).Trim() }; if ($passe -eq $nom) { $passe = '' }
      [void]$script:Buts.Add([ordered]@{ s = $sec; prol = $prol; nom = $nom; equipe = $equipe; passe = $passe })
      $script:DernierBut = [DateTime]::Now
    }
    'MatchEnded'       { Enregistrer $d }
    'MatchDestroyed'   { $script:Partie = $null; $script:Joueurs = @(); $script:Guid = ''; $script:Jeu = 'connecte' }
  }
}

# --- Petit serveur HTTP local pour la page Kickoff
$serveur = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $PortAgent)
try { $serveur.Start() } catch { Log "Port $PortAgent déjà utilisé : $_"; exit }
Log 'Agent démarré (version 3)'

function LireFichier([string]$chemin, [string]$defaut) {
  if (Test-Path $chemin) { try { return [System.IO.File]::ReadAllText($chemin, $Utf8) } catch {} }
  return $defaut
}

function Repondre {
  $client = $serveur.AcceptTcpClient()
  try {
    $client.ReceiveTimeout = 5000; $client.SendTimeout = 5000
    $flux = $client.GetStream()
    $lecteur = New-Object System.IO.StreamReader($flux, [System.Text.Encoding]::UTF8, $false, 65536, $true)
    $premiere = $lecteur.ReadLine()
    $longueur = 0
    while ($true) {
      $l = $lecteur.ReadLine(); if ($null -eq $l -or $l -eq '') { break }
      if ($l -match '^(?i)content-length:\s*(\d+)') { $longueur = [int]$Matches[1] }
    }
    if (-not $premiere) { return }
    $morceaux = $premiere.Split(' ')
    $methode = $morceaux[0]; $chemin = if ($morceaux.Length -gt 1) { $morceaux[1] } else { '/' }
    $statut = '200 OK'; $corps = ''
    if ($methode -eq 'OPTIONS') { $statut = '204 No Content' }
    elseif ($methode -eq 'POST' -and $chemin.StartsWith('/sauvegarde')) {
      # La page envoie sa sauvegarde en JSON (caractères ASCII uniquement)
      if ($longueur -le 0 -or $longueur -gt 30MB) { $statut = '400 Bad Request'; $corps = '{"ok":false}' }
      else {
        $buf = New-Object char[] $longueur; $lu = 0
        while ($lu -lt $longueur) { $r = $lecteur.Read($buf, $lu, $longueur - $lu); if ($r -le 0) { break }; $lu += $r }
        $texte = [string]::new($buf, 0, $lu)
        if ($texte.StartsWith('{') -and $texte.EndsWith('}')) {
          $tmp = $FichierSauvegarde + '.tmp'; [System.IO.File]::WriteAllText($tmp, $texte, $Utf8); Move-Item -Force $tmp $FichierSauvegarde
          $corps = '{"ok":true}'
        } else { $statut = '400 Bad Request'; $corps = '{"ok":false}' }
      }
    }
    elseif ($chemin.StartsWith('/matchs')) { $corps = HistoriqueJson }
    elseif ($chemin.StartsWith('/sauvegarde')) { $corps = LireFichier $FichierSauvegarde '{}' }
    elseif ($chemin.StartsWith('/rangs')) { $corps = LireFichier $FichierRangs '{}' }
    elseif ($chemin.StartsWith('/etat') -or $chemin -eq '/') {
      $corps = ConvertTo-Json -Compress -InputObject ([ordered]@{ agent = 'kickoff-du-midi'; version = 3; jeu = $script:Jeu; canal = $script:Canal
        matchs = $Historique.Count; derniereErreur = $script:DerniereErreur; dossier = $Dossier })
    }
    else { $statut = '404 Not Found'; $corps = '{}' }
    $octets = $Utf8.GetBytes($corps)
    $entete = "HTTP/1.1 $statut`r`nContent-Type: application/json; charset=utf-8`r`nContent-Length: " + $octets.Length +
      "`r`nAccess-Control-Allow-Origin: *`r`nAccess-Control-Allow-Methods: GET, POST, OPTIONS`r`nAccess-Control-Allow-Headers: *" +
      "`r`nAccess-Control-Allow-Private-Network: true`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
    $e = [System.Text.Encoding]::ASCII.GetBytes($entete)
    $flux.Write($e, 0, $e.Length)
    if ($octets.Length -gt 0) { $flux.Write($octets, 0, $octets.Length) }
    $flux.Flush()
  } catch { } finally { $client.Close() }
}

# --- Connexion au jeu : TCP d'abord (prévu pour les programmes), WebSocket en secours
$script:Canal = ''
$script:DerniereErreur = ''
$script:DernierLogErreur = [DateTime]::MinValue
$aucun = [System.Threading.CancellationToken]::None
$jeuTcp = $null; $fluxJeu = $null; $ws = $null; $reception = $null
$tampon = New-Object byte[] 131072
$caracteres = New-Object char[] 131072
$decodeur = $Utf8.GetDecoder()
$decoupe = New-Object KickoffJson
$morceau = New-Object System.Text.StringBuilder
$prochainEssai = [DateTime]::MinValue

function NoterErreur([string]$texte) {
  $script:DerniereErreur = $texte
  if ($texte -ne $script:ErreurNotee -or ([DateTime]::Now - $script:DernierLogErreur).TotalMinutes -ge 30) {
    Log "Rocket League introuvable : $texte"; $script:ErreurNotee = $texte; $script:DernierLogErreur = [DateTime]::Now
  }
}
function Message($ex) { $m = $ex.Message; if ($ex.InnerException) { $m = $ex.InnerException.Message }; if ($ex.Exception) { $m = $ex.Exception.Message; if ($ex.Exception.InnerException) { $m = $ex.Exception.InnerException.Message } }; return $m }

function Connecter {
  $erreurs = @()
  $c = New-Object System.Net.Sockets.TcpClient
  try {
    $ar = $c.BeginConnect('127.0.0.1', $PortTcp, $null, $null)
    if ($ar.AsyncWaitHandle.WaitOne(2500)) {
      $c.EndConnect($ar)
      if ($c.Connected) {
        $script:jeuTcp = $c; $script:fluxJeu = $c.GetStream(); $decoupe.Reset(); $script:decodeur = $Utf8.GetDecoder()
        $script:Canal = 'tcp'; $script:Jeu = 'connecte'; $script:DerniereErreur = ''; Log "Connecté à Rocket League (TCP $PortTcp)"; return
      }
    } else { $erreurs += "TCP $PortTcp : pas de réponse" }
  } catch { $erreurs += "TCP $PortTcp : " + (Message $_) }
  try { $c.Close() } catch {}

  $w = New-Object System.Net.WebSockets.ClientWebSocket
  try { $w.Options.SetRequestHeader('Origin', 'http://localhost') } catch {}
  try {
    $t = $w.ConnectAsync([Uri]"ws://127.0.0.1:$PortJeu", $aucun)
    if ($t.Wait(3000) -and $w.State -eq [System.Net.WebSockets.WebSocketState]::Open) {
      $script:ws = $w; $script:reception = $null; [void]$morceau.Clear()
      $script:Canal = 'websocket'; $script:Jeu = 'connecte'; $script:DerniereErreur = ''; Log "Connecté à Rocket League (WebSocket $PortJeu)"; return
    }
    $erreurs += "WebSocket $PortJeu : état " + $w.State
  } catch { $erreurs += "WebSocket $PortJeu : " + (Message $_) }
  try { $w.Dispose() } catch {}
  NoterErreur ($erreurs -join ' | ')
}
function Deconnecter([string]$pourquoi) {
  if ($script:jeuTcp) { try { $script:jeuTcp.Close() } catch {} }
  if ($script:ws) { try { $script:ws.Abort(); $script:ws.Dispose() } catch {} }
  $script:jeuTcp = $null; $script:fluxJeu = $null; $script:ws = $null; $script:reception = $null
  $script:Canal = ''; $script:Jeu = 'deconnecte'; Log "Jeu déconnecté ($pourquoi)"
}

# --- Boucle principale
while ($true) {
  if ($serveur.Pending()) { Repondre; continue }

  if ($null -eq $jeuTcp -and $null -eq $ws) {
    if ([DateTime]::Now -ge $prochainEssai) { $prochainEssai = [DateTime]::Now.AddSeconds(10); Connecter }
    Start-Sleep -Milliseconds 150
    continue
  }

  if ($jeuTcp) {
    try {
      if ($jeuTcp.Client.Poll(0, [System.Net.Sockets.SelectMode]::SelectRead) -and $jeuTcp.Available -eq 0) { Deconnecter 'fermé'; continue }
      if ($jeuTcp.Available -gt 0) {
        $n = $fluxJeu.Read($tampon, 0, $tampon.Length)
        if ($n -le 0) { Deconnecter 'fermé'; continue }
        $nc = $decodeur.GetChars($tampon, 0, $n, $caracteres, 0)
        foreach ($msg in $decoupe.Push([string]::new($caracteres, 0, $nc))) { Traiter $msg }
        continue
      }
    } catch { Deconnecter ('erreur : ' + (Message $_)); continue }
    Start-Sleep -Milliseconds 25
    continue
  }

  # WebSocket
  if ($ws.State -ne [System.Net.WebSockets.WebSocketState]::Open) { Deconnecter 'fermé'; continue }
  if ($null -eq $reception) {
    $segment = New-Object 'System.ArraySegment[byte]' -ArgumentList @(, $tampon)
    $reception = $ws.ReceiveAsync($segment, $aucun)
  }
  if ($reception.IsCompleted) {
    if ($reception.IsFaulted -or $reception.IsCanceled) { Deconnecter 'erreur'; continue }
    $r = $reception.Result; $reception = $null
    if ($r.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) { Deconnecter 'fermé'; continue }
    [void]$morceau.Append($Utf8.GetString($tampon, 0, $r.Count))
    if ($r.EndOfMessage) { $texte = $morceau.ToString(); [void]$morceau.Clear(); Traiter $texte }
    continue
  }
  Start-Sleep -Milliseconds 25
}
