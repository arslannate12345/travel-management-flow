$log = 'C:\Users\SURFACE\.pm2\logs\travel-django-error.log'
$lines = Get-Content $log
$groups = @{}
$i = 0
while ($i -lt $lines.Count) {
  if ($lines[$i] -match 'Traceback') {
    # find terminal error line within next 30 lines
    for ($k = $i; $k -lt [Math]::Min($i + 40, $lines.Count); $k++) {
      if ($lines[$k] -match '^(django\.db|rest_framework|ImportError|sqlite3|AttributeError|TypeError|KeyError|ValueError|NameError|FileNotFoundError|PermissionError|RecursionError)') {
        $key = ($lines[$k] -split ':')[0].Trim()
        if (-not $groups.ContainsKey($key)) { $groups[$key] = 0 }
        $groups[$key]++
        break
      }
    }
  }
  $i++
}
$groups.GetEnumerator() | Sort-Object Value -Descending | ForEach-Object { Write-Output ("{0,6}  {1}" -f $_.Value, $_.Key) }
# show unique terminal error messages
Write-Output "`n--- unique error lines ---"
$lines | Where-Object { $_ -match '^(django\.db|ImportError|sqlite3|AttributeError|TypeError|KeyError|ValueError|NameError|FileNotFoundError|PermissionError)' -or $_ -match 'Error:|error:' } | Sort-Object -Unique | Select-Object -First 30 | ForEach-Object { Write-Output $_ }
