$ErrorActionPreference = 'Stop'
$root = 'E:\workspace\DeepSeek harness workspace\LeCalc'
$base = 'https://hf-mirror.com/breezedeus/pix2text-mfr-1.5/resolve/main/'
$dir = "$root\public\models\pix2text-mfr-1.5"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
function Get-Model($rel) {
  $out = Join-Path $dir ($rel -replace '/', '\')
  $parent = Split-Path -Parent $out
  New-Item -ItemType Directory -Force -Path $parent | Out-Null
  if (Test-Path -LiteralPath $out) { $len = (Get-Item -LiteralPath $out).Length; if ($len -gt 100) { Write-Output "SKIP $rel $len"; return } }
  Write-Output "GET $rel"
  & curl.exe -L --fail --retry 4 --retry-delay 2 --connect-timeout 30 -o $out ($base + $rel)
  if ($LASTEXITCODE -ne 0) { throw "curl failed for $rel" }
  Write-Output "OK $rel $((Get-Item -LiteralPath $out).Length)"
}
Get-Model 'encoder_model.onnx'
Get-Model 'decoder_model.onnx'
Get-Model 'config.json'
Get-Model 'generation_config.json'
Get-Model 'preprocessor_config.json'
Get-Model 'special_tokens_map.json'
Get-Model 'tokenizer.json'
Get-Model 'tokenizer_config.json'
Write-Output 'DONE'