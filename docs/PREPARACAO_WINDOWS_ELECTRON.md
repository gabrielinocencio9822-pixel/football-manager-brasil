# Preparação para Exportação e Instalador Windows (.exe) — Football Manager Brasil

Este documento registra a **Etapa 1 (Preparação)** mantendo integralmente todos os sistemas, visuais, assets e comportamento atuais do jogo.

---

## 1. Cópia de Segurança Completa
- Arquivo gerado: `backups/fmb-backup-original.tar.gz`
- Conteúdo: cópia integral do projeto original antes de qualquer ajuste de preparação (`index.html`, `src/`, `public/`, `tests/`, `package.json`, `vite.config.ts`, `tsconfig.json`, `metadata.json`, `.env.example`, `.gitignore`, `bun.lock`).
- Manifesto de verificação: `backups/BACKUP_MANIFEST.txt`.

---

## 2. Como Funciona o Salvamento das Carreiras Hoje
O sistema de salvamento já é 100% local e offline (`src/utils/storage.ts`, `src/utils/customDatabase.ts`, `src/utils/gameSettings.ts`, `src/engine/universeValidator.ts`):

1. **Dados completos da carreira (Save)**
   - **IndexedDB**: banco `fmb_saves_db` (store `saves`, chave `slotId`).
   - Possui cache instantâneo em memória (`memorySaveCache`) e fila de gravação assíncrona com flush automático ao sair/ocultar a janela.
   - Faz migração automática se encontrar saves antigos no `localStorage` (`fmb_save_<slotId>`).
2. **Índice de slots e slot ativo (`localStorage`)**
   - `fmb_saves_index_v1`: lista resumida de metadados dos saves (nome, clube, temporada, data).
   - `fmb_active_slot_v1`: ID do último slot ativo.
3. **Backup de segurança antes de migrações (`localStorage`)**
   - `fmb_premig_backup_v1_<slotId>`: criado automaticamente por `createPreMigrationBackup()` quando um save de versão anterior passa por atualização de schema (`CURRENT_SAVE_SCHEMA_VERSION = 3` em `src/engine/universeValidator.ts`).
4. **Outros dados persistentes (`localStorage`)**
   - `fmb_custom_db_v1`: clubes e jogadores editados/criados no Editor.
   - `fmb_game_settings_v1`: áudio, gráficos 3D, câmera, dificuldade, teclado e controle.
   - `fmb_saved_coaches_v1`: treinadores salvos na galeria.
5. **Exportação e Importação manual (`.json`)**
   - Já disponível no Menu Principal (`Continuar Carreira` → exportar/importar backup `.json`).

---

## 3. Funcionamento 100% Offline
- Toda a lógica, clubes, jogadores, motor 3D (`Three.js`), áudio/narração sintetizados (`Web Audio API` em `src/utils/soundEngine.ts`), escudos (`/crests/*`), uniformes SVG/canvas e imagens locais (`/assets/aistudio/*`, `/src/assets/images/*`) já ficam embutidos no build `dist/`.
- Em `index.html`, o carregamento de fontes externas do Google Fonts foi configurado como não-bloqueante (`media="print"` + fallback automático do sistema), evitando travamentos sem internet.
- O script `scripts/verify-offline.mjs` (`npm run build:offline`) valida que todos os escudos de `src/data/officialCrests.ts` e imagens essenciais estão presentes em `dist/`.

---

## 4. Estrutura Organizada para Electron + Windows (.exe)
- `electron/main.cjs`: processo principal do Electron.
  - Registra o protocolo local seguro **`fmb://app/`** apontando diretamente para `dist/`, garantindo que todos os caminhos (`/crests/...`, `/assets/...`, `/src/assets/...`) funcionem offline sem alterar o código do jogo.
  - Desativa a barra de menu padrão do navegador para rodar com visual de jogo nativo.
- `electron/preload.cjs`: ponte segura (`contextIsolation: true`, `nodeIntegration: false`) expondo `window.fmbDesktop` para recursos futuros de desktop (abrir pasta de saves, gravar backups nativos em disco).
- `electron-builder.json`: configuração pronta para gerar o instalador Windows (`.exe` NSIS) e versão portátil (`.exe` Portable) na pasta `release/`.

---

## 5. Como Receber Atualizações Futuras Sem Apagar Carreiras Salvas
Esta proteção foi garantida em **3 camadas**:

1. **Origem fixa (`fmb://app`)**:
   - No navegador/Electron, `IndexedDB` e `localStorage` pertencem à origem (`origin`). Mesmo se o usuário instalar o jogo em outra pasta (`C:\`, `D:\`) ou atualizar o `.exe`, a origem `fmb://app` nunca muda — logo os saves continuam imediatamente visíveis.
2. **Diretório persistente fora da pasta de instalação (`%APPDATA%\Football Manager Brasil`)**:
   - O `electron/main.cjs` fixa `app.setName('Football Manager Brasil')` e cria as subpastas `saves-backup/` e `custom-database/` dentro de `app.getPath('userData')` (`%APPDATA%\Football Manager Brasil`).
   - O `electron-builder.json` define `"deleteAppDataOnUninstall": false` no NSIS. Atualizações substituem apenas os arquivos do programa, mantendo `%APPDATA%\Football Manager Brasil` intacto.
3. **Compatibilidade de versão do save (`CURRENT_SAVE_SCHEMA_VERSION`)**:
   - Ao lançar futuras atualizações que alterem campos de carreira, basta incrementar `CURRENT_SAVE_SCHEMA_VERSION` em `src/engine/universeValidator.ts` e preencher os novos campos com valores padrão durante o carregamento (`validateAndRepairUniverse`), preservando o backup pré-migração.

---

## 6. Próxima Etapa (No seu computador Windows, quando quiser gerar o `.exe`)
1. Instale o **Node.js LTS** (20.19+ ou 22+) no Windows.
2. Extraia o ZIP do projeto em uma pasta (ex.: `C:\Projetos\football-manager-brasil`).
3. Abra o terminal na pasta e instale todas as dependências (já inclui Vite, React, Electron e Electron Builder sem conflitos):
   ```bash
   npm install
   ```
4. Teste o build offline:
   ```bash
   npm run build:offline
   ```
5. Teste o jogo na janela Electron:
   ```bash
   npm run desktop:preview
   ```
6. Gere o instalador Windows (`.exe`):
   ```bash
   npm run desktop:build:win
   ```
   Os arquivos `.exe` (`Setup` instalador e `Portable`) serão gerados dentro da pasta `release/`.
