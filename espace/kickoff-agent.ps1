# =====================================================================
#  Kickoff du midi - agent PC
#  Tourne en arrière-plan (lancé au démarrage de Windows).
#  1. Écoute Rocket League via son API Stats (TCP 127.0.0.1:49123, sinon WebSocket 49124).
#  2. À la fin de chaque match, garde le score et les stats de chaque
#     joueur dans %APPDATA%\KickoffDuMidi\matchs.json.
#  3. Sert ces matchs à la page Kickoff sur http://localhost:49125/matchs
#  4. (version 4) Suit le match EN DIRECT : score, chrono, stats de chaque joueur,
#     position de la balle et des joueurs à chaque contact, buts, arrêts, démos.
#     Servi sur http://localhost:49125/direct et, si la page Kickoff de ton espace
#     a donné sa clé, envoyé à ton API pour que tout le monde suive le match.
#  5. (version 5) Une mise à jour du jeu remet souvent PacketSendRate à 0 (plus aucun match reçu) :
#     l'agent le remet à 10 tout seul et signale quand il faut relancer le jeu.
#  6. (version 6) Seul Baptiste peut modifier : les autres sites sont refusés, la sauvegarde demande
#     la clé de son espace, et une clé n'est acceptée qu'après vérification auprès de l'API.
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
$FichierConfig = Join-Path $Dossier 'config.json'           # clé de l'espace (donnée par la page Kickoff), jamais dans ce script
$ApiDirect = 'https://baptsrlbt-api.sarrelaboutbaptiste.workers.dev/kickoff/direct'
$ApiMoi = 'https://baptsrlbt-api.sarrelaboutbaptiste.workers.dev/moi'   # répond 200 seulement avec la bonne clé
$OriginesOk = @('https://baptsrlbt.fr', 'https://www.baptsrlbt.fr', 'https://bsarlab.github.io')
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
# --- Direct : derniers contacts (balle et joueurs), fil des actions
$script:Contacts = @{}
$script:Balle = $null
$script:Evts = New-Object System.Collections.ArrayList
$script:Seq = 0
$script:Change = $false
$script:ButImmediat = $false
$script:Horloge = -1
$script:Prol = $false
function Ms { return [DateTimeOffset]::Now.ToUnixTimeMilliseconds() }
function NouveauMatch([string]$g) { $script:Guid = $g; $script:Buts.Clear(); $script:Duree = 0; $script:Contacts = @{}; $script:Balle = $null; $script:Evts.Clear(); $script:Horloge = -1; $script:Change = $true }
function Evt([string]$type, [string]$nom, [string]$autre, $equipe, $vitesse, $x, $y) {
  $script:Seq++
  [void]$script:Evts.Add([ordered]@{ id = $script:Seq; t = (Ms); type = $type; nom = $nom; autre = $autre; equipe = $equipe; vitesse = $vitesse; x = $x; y = $y })
  while ($script:Evts.Count -gt 30) { $script:Evts.RemoveAt(0) }
  $script:Change = $true
}
function Vecteur($v) { if ($null -eq $v) { return $null } try { return @([Math]::Round([double]$v.X), [Math]::Round([double]$v.Y), [Math]::Round([double]$v.Z)) } catch { return $null } }
function DirectJson {
  $g = $script:Partie
  $equipes = @()
  if ($g) { foreach ($t in @($g.Teams)) { $equipes += [ordered]@{ n = Nombre $t.TeamNum; nom = [string]$t.Name; score = Nombre $t.Score } } }
  $joueurs = @()
  foreach ($p in @($script:Joueurs)) {
    if (-not $p) { continue }
    $nom = ([string]$p.Name).Trim(); $c = $script:Contacts[$nom]
    $j = [ordered]@{ nom = $nom; equipe = Nombre $p.TeamNum; score = Nombre $p.Score; buts = Nombre $p.Goals; tirs = Nombre $p.Shots; passes = Nombre $p.Assists
      arrets = Nombre $p.Saves; touches = Nombre $p.Touches; demos = Nombre $p.Demos; demoli = [bool]$p.bDemolished }
    if ($null -ne $p.Boost) { $j.boost = Nombre $p.Boost }
    if ($null -ne $p.Speed) { $j.vitesse = Nombre $p.Speed }
    if ($c) { $j.pos = $c.pos; $j.tc = $c.t }
    $joueurs += $j
  }
  $temps = $script:Horloge; $prol = $script:Prol
  if ($g) { $temps = Nombre $g.TimeSeconds; $prol = [bool]$g.bOvertime }
  $o = [ordered]@{ v = 4; t = (Ms); jeu = $script:Jeu; guid = $script:Guid; temps = $temps; prol = $prol; replay = [bool]$script:Ralenti
    arene = $(if ($g) { [string]$g.Arena } else { '' }); equipes = $equipes; joueurs = $joueurs; balle = $script:Balle; evts = @($script:Evts.ToArray()) }
  return (ConvertTo-Json -Compress -Depth 6 -InputObject $o)
}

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
      $script:Change = $true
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
      $imp = Vecteur $d.ImpactLocation; $vx = $null; $vy = $null; if ($imp) { $vx = $imp[0]; $vy = $imp[1] }
      Evt 'but' $nom $passe $equipe ([Math]::Round([double](Nombre $d.GoalSpeed))) $vx $vy
      $script:ButImmediat = $true
    }
    'BallHit' {
      if ($script:Ralenti) { return }
      $loc = Vecteur $d.Ball.Location
      if ($loc) {
        $t = Ms
        $script:Balle = [ordered]@{ pos = $loc; t = $t; vitesse = [Math]::Round([double]$d.Ball.PostHitSpeed); equipe = $null }
        foreach ($pl in @($d.Players)) { if ($pl) { $n = ([string]$pl.Name).Trim(); if ($n) { $script:Contacts[$n] = @{ pos = $loc; t = $t }; $script:Balle.equipe = Nombre $pl.TeamNum; $script:Balle.nom = $n } } }
        $script:Change = $true
      }
    }
    'StatfeedEvent' {
      if ($script:Ralenti) { return }
      $type = switch -Regex ([string]$d.EventName) { '^EpicSave' { 'arret-epique' } '^Save' { 'arret' } '^Shot' { 'tir' } '^Demolish' { 'demo' } '^Hat' { 'triple' } '^Aerial' { 'aerien' } '^Bicycle' { 'retourne' } default { '' } }
      if ($type -and $d.MainTarget) {
        $autre = ''; if ($d.SecondaryTarget) { $autre = ([string]$d.SecondaryTarget.Name).Trim() }
        Evt $type (([string]$d.MainTarget.Name).Trim()) $autre (Nombre $d.MainTarget.TeamNum) $null $null $null
      }
    }
    'ClockUpdatedSeconds' { $script:Horloge = Nombre $d.TimeSeconds; $script:Prol = [bool]$d.bOvertime; $script:Change = $true }
    'CountdownBegin'   { Evt 'engagement' '' '' $null $null $null $null }
    'MatchEnded'       { Enregistrer $d; Evt 'fin' '' '' (Nombre $d.WinnerTeamNum) $null $null $null; $script:ButImmediat = $true }
    'MatchDestroyed'   { $script:Partie = $null; $script:Joueurs = @(); $script:Guid = ''; $script:Jeu = 'connecte'; $script:Change = $true; $script:ButImmediat = $true }
  }
}

# --- Petit serveur HTTP local pour la page Kickoff
$serveur = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $PortAgent)
try { $serveur.Start() } catch { Log "Port $PortAgent déjà utilisé : $_"; exit }
Log 'Agent démarré (version 6)'

function LireFichier([string]$chemin, [string]$defaut) {
  if (Test-Path $chemin) { try { return [System.IO.File]::ReadAllText($chemin, $Utf8) } catch {} }
  return $defaut
}

# Une clé n'est gardée que si l'API la reconnaît
function CleValide([string]$cle) {
  try {
    $h = New-Object System.Net.Http.HttpClient; $h.Timeout = [TimeSpan]::FromSeconds(6)
    $q = New-Object System.Net.Http.HttpRequestMessage([System.Net.Http.HttpMethod]::Get, $ApiMoi)
    $q.Headers.TryAddWithoutValidation('Authorization', 'Bearer ' + $cle) | Out-Null
    return [bool]$h.SendAsync($q).Result.IsSuccessStatusCode
  } catch { return $false }
}

function Repondre {
  $client = $serveur.AcceptTcpClient()
  try {
    $client.ReceiveTimeout = 5000; $client.SendTimeout = 5000
    $flux = $client.GetStream()
    $lecteur = New-Object System.IO.StreamReader($flux, [System.Text.Encoding]::UTF8, $false, 65536, $true)
    $premiere = $lecteur.ReadLine()
    $longueur = 0; $origine = ''; $hote = ''; $cleRecue = ''

    while ($true) {
      $l = $lecteur.ReadLine(); if ($null -eq $l -or $l -eq '') { break }
      if ($l -match '^(?i)content-length:\s*(\d+)') { $longueur = [int]$Matches[1] }
      if ($l -match '^(?i)origin:\s*(.+)$') { $origine = $Matches[1].Trim() }
      if ($l -match '^(?i)host:\s*(.+)$') { $hote = $Matches[1].Trim() }
      if ($l -match '^(?i)x-kickoff-cle:\s*(.+)$') { $cleRecue = $Matches[1].Trim() }
    }
    if (-not $premiere) { return }
    $morceaux = $premiere.Split(' ')
    $methode = $morceaux[0]; $chemin = if ($morceaux.Length -gt 1) { $morceaux[1] } else { '/' }
    $statut = '200 OK'; $corps = ''
    $origineOk = $OriginesOk -contains $origine
    $hoteOk = ($hote -eq "localhost:$PortAgent") -or ($hote -eq "127.0.0.1:$PortAgent")
    $moi = [bool]$script:Cle -and ($cleRecue -ceq $script:Cle)
    if (-not $hoteOk -or ($origine -ne '' -and -not $origineOk)) { $statut = '403 Forbidden'; $corps = '{"ok":false}' }
    elseif ($methode -eq 'OPTIONS') { $statut = '204 No Content' }
    elseif ($chemin.StartsWith('/sauvegarde') -and -not $moi) { $statut = '403 Forbidden'; $corps = '{"ok":false}' }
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
    elseif ($methode -eq 'POST' -and $chemin.StartsWith('/config')) {
      # Seule la page Kickoff du site peut donner la clé ; l'adresse de l'API est fixée dans ce script
      $corps = '{"ok":false}'; $statut = '403 Forbidden'
      if ($OriginesOk -contains $origine -and $longueur -gt 0 -and $longueur -lt 2000) {
        $buf = New-Object char[] $longueur; $lu = 0
        while ($lu -lt $longueur) { $r = $lecteur.Read($buf, $lu, $longueur - $lu); if ($r -le 0) { break }; $lu += $r }
        try { $cfg = ([string]::new($buf, 0, $lu)) | ConvertFrom-Json } catch { $cfg = $null }
        if ($cfg -and ([string]$cfg.cle) -match '^[\x21-\x7E]{16,300}$' -and (CleValide ([string]$cfg.cle))) {
          [System.IO.File]::WriteAllText($FichierConfig, (ConvertTo-Json -Compress -InputObject ([ordered]@{ cle = [string]$cfg.cle })), $Utf8)
          $script:Cle = [string]$cfg.cle; $statut = '200 OK'; $corps = '{"ok":true}'; Log 'Clé de l''espace reçue : le direct sera partagé'
        }
      }
    }
    elseif ($chemin.StartsWith('/direct')) { $corps = DirectJson }
    elseif ($chemin.StartsWith('/matchs')) { $corps = HistoriqueJson }
    elseif ($chemin.StartsWith('/sauvegarde')) { $corps = LireFichier $FichierSauvegarde '{}' }
    elseif ($chemin.StartsWith('/rangs')) { $corps = LireFichier $FichierRangs '{}' }
    elseif ($chemin.StartsWith('/etat') -or $chemin -eq '/') {
      $corps = ConvertTo-Json -Compress -InputObject ([ordered]@{ agent = 'kickoff-du-midi'; version = 6; moi = $moi; jeu = $script:Jeu; canal = $script:Canal
        matchs = $Historique.Count; derniereErreur = $script:DerniereErreur; dossier = $Dossier; direct = $true; partage = [bool]$script:Cle; envoi = $script:EtatEnvoi
        reglage = $script:Reglage; relancer = [bool]$script:Relancer })
    }
    else { $statut = '404 Not Found'; $corps = '{}' }
    $octets = $Utf8.GetBytes($corps)
    # Seules les pages du site peuvent lire les réponses
    $partageAvec = $OriginesOk[0]; if ($origineOk) { $partageAvec = $origine }
    $entete = "HTTP/1.1 $statut`r`nContent-Type: application/json; charset=utf-8`r`nContent-Length: " + $octets.Length +
      "`r`nAccess-Control-Allow-Origin: $partageAvec`r`nVary: Origin`r`nAccess-Control-Allow-Methods: GET, POST, OPTIONS`r`nAccess-Control-Allow-Headers: Content-Type, X-Kickoff-Cle" +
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
        $script:Canal = 'tcp'; $script:Jeu = 'connecte'; $script:Relancer = $false; $script:DerniereErreur = ''; Log "Connecté à Rocket League (TCP $PortTcp)"; return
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
      $script:Canal = 'websocket'; $script:Jeu = 'connecte'; $script:Relancer = $false; $script:DerniereErreur = ''; Log "Connecté à Rocket League (WebSocket $PortJeu)"; return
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

# --- Envoi du direct à l'API (sans bloquer la lecture du jeu)
$script:Cle = ''
if (Test-Path $FichierConfig) { try { $script:Cle = [string]((LireFichier $FichierConfig '{}') | ConvertFrom-Json).cle } catch {} }
try { Add-Type -AssemblyName System.Net.Http } catch {}
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$script:Http = $null; $script:Envoi = $null; $script:DernierEnvoi = [DateTime]::MinValue; $script:EtatEnvoi = ''
function EnvoyerDirect {
  if (-not $script:Cle) { return }
  if ($script:Envoi -and -not $script:Envoi.IsCompleted) { return }
  if ($script:Envoi) { if ($script:Envoi.IsFaulted) { $script:EtatEnvoi = 'erreur réseau' } elseif ($script:Envoi.Result.IsSuccessStatusCode) { $script:EtatEnvoi = 'ok' } else { $script:EtatEnvoi = 'refusé (' + [int]$script:Envoi.Result.StatusCode + ')' } ; $script:Envoi = $null }
  $attente = 1000; if ($script:Jeu -ne 'en-match') { $attente = 5000 }
  if (-not $script:ButImmediat -and (([DateTime]::Now - $script:DernierEnvoi).TotalMilliseconds -lt $attente)) { return }
  if (-not $script:Change -and -not $script:ButImmediat) { return }
  try {
    if (-not $script:Http) { $script:Http = New-Object System.Net.Http.HttpClient; $script:Http.Timeout = [TimeSpan]::FromSeconds(8) }
    $req = New-Object System.Net.Http.HttpRequestMessage([System.Net.Http.HttpMethod]::Post, $ApiDirect)
    $req.Headers.TryAddWithoutValidation('Authorization', 'Bearer ' + $script:Cle) | Out-Null
    $req.Content = New-Object System.Net.Http.StringContent((DirectJson), $Utf8, 'application/json')
    $script:Envoi = $script:Http.SendAsync($req)
  } catch { $script:EtatEnvoi = 'erreur : ' + (Message $_) }
  $script:DernierEnvoi = [DateTime]::Now; $script:Change = $false; $script:ButImmediat = $false
}

# --- Réglage du jeu : l'API Stats est coupée si PacketSendRate vaut 0
$script:Reglage = 'inconnu'   # ok, repare, bloque (écriture refusée) ou inconnu (fichier introuvable)
$script:Relancer = $false     # le jeu tourne avec un réglage lu avant la réparation
$script:ProchainReglage = [DateTime]::MinValue

function CorrigerReglage([string]$texte) {
  # Renvoie le texte corrigé, ou $null s'il n'y a rien à changer
  $ligne = [regex]::Match($texte, '(?im)^([ \t]*PacketSendRate[ \t]*=[ \t]*)([^\r\n;]*)')
  if ($ligne.Success) {
    $valeur = 0
    if ([int]::TryParse($ligne.Groups[2].Value.Trim(), [ref]$valeur) -and $valeur -gt 0) { return $null }
    $debut = $ligne.Groups[2].Index
    return $texte.Substring(0, $debut) + '10' + $texte.Substring($debut + $ligne.Groups[2].Length)
  }
  $section = [regex]::Match($texte, '(?im)^[ \t]*\[TAGame\.MatchStatsExporter_TA\][ \t]*')
  if (-not $section.Success) { return $null }
  $fin = $section.Index + $section.Length
  return $texte.Substring(0, $fin) + "`r`nPacketSendRate=10" + $texte.Substring($fin)
}

function DossiersReglage([string]$exe) {
  $racines = @()
  if ($exe) { $racines += (Split-Path (Split-Path (Split-Path $exe))) }   # ...\Binaries\Win64\RocketLeague.exe
  if ($env:ProgramData) {
    $manifestes = Join-Path $env:ProgramData 'Epic\EpicGamesLauncher\Data\Manifests'
    foreach ($f in @(Get-ChildItem -Path $manifestes -Filter '*.item' -ErrorAction SilentlyContinue)) {
      try { $i = [System.IO.File]::ReadAllText($f.FullName) | ConvertFrom-Json
        if ([string]$i.DisplayName -like 'Rocket League*' -and $i.InstallLocation) { $racines += [string]$i.InstallLocation } } catch {}
    }
  }
  $racines += 'C:\Program Files\Epic Games\rocketleague'
  $racines += 'C:\Program Files (x86)\Steam\steamapps\common\rocketleague'
  return @($racines | ForEach-Object { $_.TrimEnd('\', '/') + '\TAGame\Config' } | Select-Object -Unique)
}

function VerifierReglage {
  $script:ProchainReglage = [DateTime]::Now.AddSeconds(30)
  try {
    $proc = Get-CimInstance Win32_Process -Filter "Name='RocketLeague.exe'" -ErrorAction SilentlyContinue | Select-Object -First 1
    $exe = ''; if ($proc) { $exe = [string]$proc.ExecutablePath }
    $etat = 'inconnu'; $modifie = [DateTime]::MinValue
    foreach ($dossierJeu in @(DossiersReglage $exe)) {
      foreach ($nom in @('TAStatsAPI.ini', 'DefaultStatsAPI.ini')) {
        $ini = Join-Path $dossierJeu $nom
        if (-not (Test-Path -LiteralPath $ini)) { continue }
        if ($etat -eq 'inconnu') { $etat = 'ok' }
        $corrige = CorrigerReglage ([System.IO.File]::ReadAllText($ini))
        if ($null -ne $corrige) {
          try {
            [System.IO.File]::WriteAllText($ini, $corrige, $Utf8)
            $etat = 'repare'; Log "Réglage du jeu réparé (PacketSendRate=10) : $ini"
          } catch {
            if ($script:Reglage -ne 'bloque') { Log "Réglage du jeu à 0, écriture refusée : $ini ($_)" }
            $etat = 'bloque'; break
          }
        }
        $date = (Get-Item -LiteralPath $ini).LastWriteTime
        if ($date -gt $modifie) { $modifie = $date }
      }
      if ($etat -ne 'inconnu') { break }
    }
    $script:Reglage = $etat
    # Le jeu ne lit ce fichier qu'à son démarrage
    $script:Relancer = [bool]($proc -and $etat -ne 'inconnu' -and $etat -ne 'bloque' -and $proc.CreationDate -lt $modifie)
  } catch { Log "Vérification du réglage impossible : $_" }
}

# --- Boucle principale
while ($true) {
  if ($serveur.Pending()) { Repondre; continue }
  EnvoyerDirect

  if ($null -eq $jeuTcp -and $null -eq $ws) {
    if ([DateTime]::Now -ge $script:ProchainReglage) { VerifierReglage }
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
