# Por que existe um arquivo `.keystore` aqui, versionado no Git?

Isso é **intencional** — não é um segredo vazado por engano.

A pasta `android/` deste projeto é gerada automaticamente (pelo `expo prebuild`)
toda vez que o APK é compilado, inclusive dentro do GitHub Actions. Se
deixássemos o Android gerar uma chave de assinatura "debug" nova a cada
build, cada APK novo seria assinado com uma chave diferente — e o Android
se recusaria a instalar uma atualização por cima da versão anterior (ia
pedir para desinstalar o app primeiro, **apagando os KM já salvos do seu
pai**).

Para evitar isso, este arquivo (`debug.keystore`) é uma chave de assinatura
fixa, gerada uma única vez, e reaproveitada em todo build. O workflow do
GitHub Actions (`.github/workflows/build-apk.yml`) copia este arquivo para
dentro de `android/app/debug.keystore` depois do `expo prebuild`, então
todo APK gerado — hoje ou daqui a um ano — é assinado com a mesma chave, e
atualizações instalam normalmente por cima da versão antiga.

Senha da keystore e da chave: `android` (o padrão universal de chaves de
debug do Android/React Native). Isso é seguro de ficar público porque uma
chave "debug" não protege nada de valioso — ela só garante que os builds
são consistentes entre si. **Nunca faça isso com uma chave de produção/Play
Store "release"**, que sim precisa ficar em segredo.

Se um dia você quiser invalidar essa chave (por exemplo, se quiser publicar
este app na Google Play Store de verdade), gere uma chave de release normal
seguindo o guia oficial: https://reactnative.dev/docs/signed-apk-android
