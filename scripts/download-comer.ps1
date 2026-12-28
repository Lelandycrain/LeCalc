$ErrorActionPreference = 'Stop'
$root = 'E:\workspace\DeepSeek harness workspace\LeCal'
New-Item -ItemType Directory -Force -Path "$root\public\models\comer", "$root\public\models\pix2text-mfr-1.5", "$root\public\models\whisper-base\onnx" | Out-Null
function Get-File($url, $out) {
  if (Test-Path -LiteralPath $out) { $len = (Get-Item -LiteralPath $out).Length; if ($len -gt 100) { Write-Output "SKIP $out $len"; return } }
  Write-Output "GET $url"
  & curl.exe -L --fail --retry 3 --retry-delay 2 --connect-timeout 30 -o $out $url
  if ($LASTEXITCODE -ne 0) { throw "curl failed for $url" }
  Write-Output "OK $out $((Get-Item -LiteralPath $out).Length)"
}
$comer = 'https://ghproxy.net/https://github.com/kimseungdae/ink-on/releases/download/v0.1.0/'
Get-File ($comer + 'encoder_int8.onnx') "$root\public\models\comer\encoder_int8.onnx"
Get-File ($comer + 'decoder_int8.onnx') "$root\public\models\comer\decoder_int8.onnx"
Get-File ($comer + 'vocab.json') "$root\public\models\comer\vocab.json"
