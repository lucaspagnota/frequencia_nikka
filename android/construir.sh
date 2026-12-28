#!/usr/bin/env bash
# Gera public/frequencia-nikka.apk. Só é preciso rodar de novo se mudar algo em android/:
# as telas vêm do endereço publicado.
# Ubuntu: apt install aapt zipalign apksigner dalvik-exchange default-jdk
# Uso: ANDROID_JAR=android.jar CHAVE=chave.p12 SENHA_ARQUIVO=senha.txt VERSAO=1 android/construir.sh
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_JAR:?}" "${CHAVE:?}" "${SENHA_ARQUIVO:?}" "${VERSAO:?}"
T=$(mktemp -d)
mkdir "$T/classes" "$T/gerado"
aapt2 compile --dir res -o "$T/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml --java "$T/gerado" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$VERSAO" --version-name "1.$VERSAO" \
  -o "$T/base.apk" "$T/res.zip"
javac -nowarn --release 8 -encoding UTF-8 -cp "$ANDROID_JAR" -d "$T/classes" $(find src "$T/gerado" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$T/classes.dex" "$T/classes"
(cd "$T" && zip -qj base.apk classes.dex)
zipalign -f 4 "$T/base.apk" "$T/alinhado.apk"
apksigner sign --v4-signing-enabled false --ks "$CHAVE" --ks-key-alias nikka --ks-pass "file:$SENHA_ARQUIVO" --out ../public/frequencia-nikka.apk "$T/alinhado.apk"
apksigner verify --verbose ../public/frequencia-nikka.apk | head -4
