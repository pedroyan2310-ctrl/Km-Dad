# 🚛 KM do Pai

App Android que conta, sozinho e pelo GPS, quantos quilômetros um
caminhoneiro roda desde que instalou o app — sem precisar apertar nada
enquanto dirige. Feito em React Native + Expo.

> Visual escuro, laranja/amarelo, números grandes e poucos botões — pensado
> para ser lido em 5 segundos com o celular no painel do caminhão.

---

## 1. O que o app faz

- **Tela inicial:** número GIGANTE com o total de km desde a instalação, e
  logo abaixo os km de hoje, da semana e do mês.
- **Rastreamento automático:** usa o GPS em segundo plano — funciona com o
  app fechado ou a tela bloqueada, e funciona offline (os km são calculados
  no próprio celular; não existe nenhum servidor envolvido).
- **Filtro de movimento:** só conta quilômetros acima de 10 km/h, pra não
  contar quando ele anda a pé no posto.
- **Pausar / Continuar** e **"Estou de folga hoje"** (a folga expira
  sozinha à meia-noite).
- **Histórico de viagens**, um dia por linha: data, cidade de partida
  (quando há internet para descobrir), km rodados e tempo dirigindo.
- **Velocidade atual** na tela, enquanto estiver rastreando.
- **Telas de parabéns** em 1.000 km, 10.000 km, 50.000 km, e a cada 50.000
  km depois disso.
- **Botão de compartilhar** o total no WhatsApp.

### O que ficou de fora de propósito

O pedido original juntava "guardar os km offline" e "sincronizar quando
voltar a internet" no mesmo item. Mas contar km **não precisa de internet
em nenhum momento** — a conta é feita 100% no celular, com o GPS. A
**única** coisa que realmente depende de internet é descobrir o *nome* da
cidade onde cada dia começou (isso usa um serviço de geocodificação, que
precisa de conexão); por isso só essa parte "sincroniza" quando a internet
volta. Achei melhor deixar isso claro aqui do que fingir que existe uma
nuvem guardando os dados — **não existe**: tudo vive só naquele celular.
Se o app for desinstalado ou o aparelho for trocado, o histórico se perde.

---

## 2. Estrutura do projeto

```
km-do-pai/
├── App.js                        # Tela raiz — decide qual tela mostrar
├── index.js                      # Ponto de entrada (registra a tarefa de GPS)
├── app.json                      # Configuração do app (nome, permissões, ícone)
├── android-signing/              # Chave de assinatura fixa (ver README dentro da pasta)
├── assets/                       # Ícones e splash (gerados do zero, sem usar imagem de terceiros)
├── src/
│   ├── theme/colors.js           # Cores, espaçamentos e tamanhos de fonte
│   ├── db/database.js            # Banco local (SQLite) — única fonte de verdade dos KM
│   ├── services/
│   │   ├── distanceCalculator.js # O "cérebro": decide quando somar distância
│   │   ├── milestones.js         # Detecta 1.000 / 10.000 / 50.000 km...
│   │   ├── trackingController.js # Liga/desliga o GPS, permissões, pausa, folga
│   │   ├── geocodingSync.js      # Descobre o nome da cidade quando há internet
│   │   └── formatters.js         # Datas, números e durações em pt-BR
│   ├── tasks/locationTask.js     # A tarefa que roda em 2º plano e grava os KM
│   ├── components/                # Peças de UI reutilizáveis (botão, cartão, etc.)
│   └── screens/                   # Onboarding, Home e Histórico
└── .github/workflows/build-apk.yml  # Gera o .apk automaticamente no GitHub
```

---

## 3. Passo a passo: gerar o APK pelo GitHub

Você não precisa instalar Android Studio nem nada parecido — quem compila é
o próprio GitHub, de graça, toda vez que você pedir.

### 3.1. Suba este projeto para um repositório no GitHub

Se este projeto já veio como uma pasta no seu computador:

```bash
cd km-do-pai
git init                                   # pule se já aparecer "git log" funcionando
git add .
git commit -m "Primeira versão do KM do Pai"
```

Depois, no site do GitHub:
1. Crie uma conta (se ainda não tiver) em https://github.com
2. Clique em **New repository** (pode ser privado).
3. Dê um nome (ex: `km-do-pai`) e clique em **Create repository**.
4. Copie os comandos que o GitHub mostra em "…or push an existing
   repository from the command line", algo como:

```bash
git remote add origin https://github.com/SEU-USUARIO/km-do-pai.git
git branch -M main
git push -u origin main
```

### 3.2. Rode o workflow que gera o APK

1. No site do GitHub, abra o seu repositório.
2. Clique na aba **Actions**.
3. Na lista da esquerda, clique em **"Gerar APK do KM do Pai"**.
4. Clique no botão **"Run workflow"** (lado direito) → **Run workflow**
   de novo para confirmar.
   - Isso também roda sozinho automaticamente toda vez que você enviar
     (`git push`) uma mudança para a branch `main`.
5. Espere alguns minutos (aparece uma bolinha amarela girando → ✅ verde
   quando terminar).

### 3.3. Baixe o APK

1. Clique em cima da execução que terminou (✅ verde).
2. Role até **Artifacts**, no final da página.
3. Clique em **km-do-pai-apk** para baixar um `.zip`.
4. Descompacte — dentro está o `app-release.apk`. É esse arquivo que vai
   para o celular do seu pai.

---

## 4. Instalar no celular do seu pai

1. Mande o `app-release.apk` para o celular dele (por WhatsApp "mensagem
   para você mesmo", Google Drive, cabo USB, o que for mais fácil).
2. No celular, toque no arquivo `.apk` para abrir.
3. O Android vai avisar que é "de fonte desconhecida" — isso é normal para
   qualquer app que não veio da Play Store. Toque em **"Instalar assim
   mesmo"** (o texto exato varia por aparelho/versão do Android).
4. Abra o app.

---

## 5. Configuração inicial — a parte mais importante

Na primeira vez que abrir, o app explica e pede a permissão de localização
em duas etapas (isso é uma exigência do próprio Android, a partir da
versão 11, não uma escolha deste app):

1. Primeiro pede a localização "enquanto usa o app".
2. Depois, pede a localização **"o tempo todo"** — isso abre as
   Configurações do Android. É preciso tocar em **Permissões** (ou
   **Localização**) → **"Permitir o tempo todo"**, e depois voltar para o
   app (o app detecta sozinho quando você volta).

### Desative a otimização de bateria para o app (muito importante!)

Isso é a causa nº 1 de apps de GPS "pararem sozinhos" em segundo plano —
acontece com o KM do Pai, com Waze, com Google Maps, com qualquer um.
Alguns fabricantes de celular (principalmente os mais comuns no Brasil) têm
gerenciadores de bateria próprios, mais agressivos que o do Android puro, e
matam apps em segundo plano mesmo com a permissão de localização concedida:

- **Xiaomi / Redmi / Poco (MIUI / HyperOS):** Configurações → Apps →
  Gerenciar apps → KM do Pai → Economia de bateria → **Sem restrições**.
  Depois: Configurações → Bateria → Início automático → ative o KM do Pai.
- **Samsung:** Configurações → Cuidados com o dispositivo → Bateria →
  Limites de uso em segundo plano → tire o KM do Pai de "Apps em
  hibernação" / "Apps não monitorados" → **sem restrição**.
- **Motorola:** Configurações → Apps → KM do Pai → Bateria → **Sem
  restrições**.
- **Qualquer Android:** Configurações → Apps → KM do Pai → Bateria →
  **Não otimizar / Sem restrições**.

Recomendo também deixar o celular **sempre carregando** no painel — o GPS
em segundo plano consome bateria de verdade.

---

## 6. Como testar se o rastreamento em segundo plano funciona de verdade

1. Abra o app e anote o número total de km.
2. Fechar de verdade o app (não só apertar "voltar" — abra os apps
   recentes e deslize o KM do Pai para fora) **e** bloqueie a tela.
3. Ande de carro/caminhão por uns 5–10 minutos, acima de 10 km/h.
4. Durante esse tempo, puxe a barra de notificações: deve aparecer uma
   notificação fixa "KM do Pai — Contando os quilômetros rodados em
   segundo plano". Se ela estiver lá, o Android está mantendo o
   rastreamento vivo de verdade.
5. Reabra o app: o total deve ter aumentado, e o histórico deve mostrar o
   dia de hoje com os km e o tempo dirigindo.

### Teste rápido sem sair de casa (para quem for mexer no código)

Se você tem o celular ligado por cabo e o `adb` instalado, dá pra simular
localização sem precisar dirigir de verdade:
1. No celular: Opções do desenvolvedor → **"Selecionar app de localização
   fictícia"** → escolha um app de localização falsa (ex: um app simples
   de "mock location" da Play Store).
2. Nesse app, crie um trajeto com pontos que se movem mais de 10 km/h entre
   si, com poucos segundos de diferença.
3. Acompanhe o número subir na tela do KM do Pai.

---

## 7. Como o cálculo de km funciona por baixo dos panos

Todo o cálculo mora em `src/services/distanceCalculator.js`, comentado e
com constantes fáceis de ajustar no topo do arquivo. Resumo das regras
(todas pensadas para nunca "inventar" quilômetro que não rolou):

- Pontos de GPS com precisão pior que **35 metros** são descartados.
- Se passar mais de **2 minutos** entre um ponto e o outro, aquele trecho
  não soma distância (evita contar a linha reta de "o app ficou fechado
  por 1 hora" como se fosse estrada percorrida).
- Velocidades acima de **180 km/h** calculadas entre dois pontos são
  tratadas como erro de GPS e descartadas.
- Abaixo de **10 km/h**, não conta (conforme pedido).
- Deslocamentos menores que 5 metros são ignorados (tremedeira do GPS
  parado).

Se um dia você achar que está contando km "de menos" ou "de mais", é ali
que se ajusta.

---

## 8. Decisões de design que vale saber

- **Sem React Navigation / Expo Router:** o app tem só 3 telas numa
  sequência simples, então troquei a navegação por um controle de estado
  bem simples em `App.js`. Isso significa menos dependências nativas — e
  menos coisa que pode quebrar na hora de compilar.
- **Chave de assinatura fixa** (`android-signing/`): para que uma
  atualização futura do app instale por cima da versão antiga sem apagar
  os km já salvos. Leia `android-signing/README.md` para entender por que
  esse arquivo fica no repositório de propósito.
- **Sem conta/nuvem:** tudo fica no SQLite local do celular
  (`src/db/database.js`). Mais simples, mais privado, funciona 100%
  offline — mas não há backup automático.

---

## 9. Problemas comuns

- **"Sem espaço/erro ao instalar o APK":** desinstale qualquer versão
  antiga primeiro, ou confirme que o novo APK foi gerado com a mesma chave
  (seção 8) — instalar um APK assinado com chave diferente por cima de um
  já instalado sempre falha no Android.
- **"Os km não aumentam":** confira a seção 5 (permissão "o tempo todo" +
  otimização de bateria). É de longe a causa mais comum.
- **O workflow do GitHub falhou:** abra a execução em vermelho, clique no
  passo que falhou para ver o log. Os passos são bem diretos (instalar
  dependências → gerar projeto Android → compilar); o log costuma apontar
  exatamente a linha do problema.
- **Quer mudar o nome do pacote, cores, ou textos:** `app.json` (nome,
  permissões) e `src/theme/colors.js` (cores/tamanhos) são os primeiros
  lugares para olhar.
