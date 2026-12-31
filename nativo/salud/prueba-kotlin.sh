#!/bin/sh
# Prueba la lógica de Android sin el SDK: hace falta Java, `kotlinc` (KOTLINC) y una carpeta con junit, hamcrest y org.json (JARS).
# Con el SDK instalado basta con: cd android && ./gradlew :sayago-salud:testDebugUnitTest
set -e; D=$(cd "$(dirname "$0")" && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; C=$(ls "$JARS"/*.jar | tr '\n' ':')
"${KOTLINC:-kotlinc}" -nowarn -cp "$C" -include-runtime -d "$T/n.jar" "$D/android/src/main/kotlin/com/sayago/salud/Nucleo.kt" "$D/android/src/test/kotlin/com/sayago/salud/NucleoTest.kt"
CASOS="$D/casos" java -cp "$T/n.jar:$C" org.junit.runner.JUnitCore com.sayago.salud.NucleoTest
