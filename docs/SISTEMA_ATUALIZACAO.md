# Sistema de Atualização Automática via GitHub Releases — Football Manager Brasil (Windows + Electron)

Repositório oficial configurado:
**`https://github.com/gabrielinocencio9822-pixel/football-manager-brasil`**

---

## 1. Como Funciona Sem Reenviar o Instalador Completo

O jogo utiliza uma arquitetura em **duas camadas** no Electron (`electron/main.cjs`):

1. **Instalador Base (`.exe`)**: enviado na primeira instalação (ou quando houver mudança nativa do Electron). Contém todos os escudos (`/crests/*`), imagens estáticas e o motor desktop.
2. **Pacote de Atualização Leve (`fmb-patch-X.Y.Z.zip`) + `manifest.json`**: publicados como assets nas **GitHub Releases**.
   - Ao abrir o jogo, a verificação automática consulta:
     `https://github.com/gabrielinocencio9822-pixel/football-manager-brasil/releases/latest/download/manifest.json`
   - O GitHub redireciona automaticamente para a última Release publicada.
   - Se houver nova versão, aparece o aviso dentro do jogo para baixar e instalar em poucos segundos (~3 MB em vez do instalador completo).
   - O protocolo `fmb://app/` passa a carregar o código da nova versão em `%APPDATA%\Football Manager Brasil\updates\versions\vX.Y.Z\`, reutilizando escudos e mídias inalteradas da instalação base.

> **Importante:** O repositório `football-manager-brasil` precisa estar **Público** no GitHub para que os jogadores consigam baixar atualizações pelo jogo sem autenticação.

---

## 2. Preservação de Dados, Backup Automático e Rollback

1. **Carreiras e Dados Protegidos**: saves (`IndexedDB`), índice de slots, clubes/jogadores editados (`fmb_custom_db_v1`), presets de treinador e configurações ficam gravados em `%APPDATA%\Football Manager Brasil\` sob a origem fixa `fmb://app`.
2. **Backup Automático Pré-Atualização**: antes de baixar/instalar qualquer atualização, o jogo salva um snapshot completo em `%APPDATA%\Football Manager Brasil\updates\pre-update-backups\<data>_v<atual>_to_v<nova>\`.
3. **Verificação Criptográfica + Redirect HTTPS**: o atualizador valida HTTPS inclusive após redirecionamentos do GitHub (`objects.githubusercontent.com`), verifica o **SHA-256** antes de extrair e suporta assinatura digital **Ed25519** (`publicKeyPem`).
4. **Reversão (Rollback) + Watchdog**: na **Central de Atualizações**, o jogador pode clicar em **"Voltar para vX.Y.Z"** a qualquer momento; se uma versão falhar ao abrir em 15s, o Electron reverte automaticamente.

---

## 3. Como Publicar a Primeira Versão (`v1.0.0`)

1. Suba os arquivos deste projeto para o repositório `gabrielinocencio9822-pixel/football-manager-brasil` (branch `main`).
2. Gere o instalador Windows (`.exe`) localmente no Windows:
   ```bash
   npm install
   npm run desktop:build:win
   ```
   *(Ou execute manualmente a Action **Publicar Atualização via GitHub Releases** na aba **Actions** do GitHub marcando **Também compilar e anexar instalador Windows (.exe)**).*
3. Gere também o pacote inicial `manifest.json` + `fmb-patch-1.0.0.zip`:
   ```bash
   npm run update:pack -- --version=1.0.0 --title="Lançamento Oficial v1.0.0"
   ```
4. No GitHub (**Releases → Draft a new release**), crie a tag `v1.0.0`, anexe os instaladores `.exe` de `release/` junto com `release/updates/manifest.json` e `release/updates/fmb-patch-1.0.0.zip`, e publique.

---

## 4. Como Lançar as Próximas Atualizações (`v1.0.1`, `v1.0.2`, ...)

### Opção A — Automática via GitHub Actions (`.github/workflows/release-update.yml`)

1. Altere `"version"` no `package.json` (ex.: de `"1.0.0"` para `"1.0.1"`).
2. Envie o código e a tag correspondente para o GitHub:
   ```bash
   git add .
   git commit -m "Atualização v1.0.1"
   git tag v1.0.1
   git push origin main --tags
   ```
3. O GitHub Actions compila automaticamente `release/updates/fmb-patch-1.0.1.zip` e `release/updates/manifest.json` e publica a Release `v1.0.1`.

### Opção B — Manual pelo Painel Web do GitHub

1. Atualize `"version"` no `package.json` (ex.: `"1.0.1"`).
2. Compile e gere o pacote leve:
   ```bash
   npm run update:pack -- --title="Melhorias e Correções 1.0.1" --notes="Novidade 1|Correção 2"
   ```
   *(Use `--full` se tiver adicionado/alterado escudos ou imagens estáticas.)*
3. No GitHub (**Releases → Draft a new release**), crie a tag `v1.0.1`, anexe os 2 arquivos de `release/updates/`:
   - `manifest.json`
   - `fmb-patch-1.0.1.zip`
4. Deixe marcada como **Latest release** e publique.

Assim que publicar, quem já tiver a `v1.0.0` instalada receberá o aviso dentro do jogo e atualizará com backup automático sem baixar o instalador completo.
