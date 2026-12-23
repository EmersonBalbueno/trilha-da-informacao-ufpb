# Trilha da Informação — Pacote Completo (v5.9.11)

**Autoria:** BALBUENO — Emerson Balbueno Teles  
**Escopo:** Biblioteconomia (DCI / CCSA / UFPB) · 58 casas · 162 cartas · Offline-First + Salas Online (Firebase) · WCAG 2.1 AA/AAA

## Conteúdo deste pacote
- `index.html` — Aplicativo completo `v5.9.11`, 3 paletas suaves (**Ametista**, **Petróleo**, **Acervo**), botão Instalar prateado, Pix ativo e **Guardião automático contra agentes externos**.
- `pix-config.js` — Chave Pix cadastrada (`balbueno2027pesq.indep@gmail.com`, tipo `E-mail`, texto atualizado para *offline e salas online*).
- `sw.js` — Service Worker `trilha-info-ufpb-v5.9.11` com isolamento estrito de cache e eliminação automática de caches externos presos no escopo do Trilha (sem afetar o Caderno de Estudo em `/caderno-de-estudo/`).
- `manifest.webmanifest` + `icons/` (`icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) — Conjunto PWA completo.
- `limpar-agentes-externos.ps1` — Script PowerShell opcional para remover de uma pasta local do repositório eventuais sobras de outros apps (como `estudos/`, `prompts/`, `manifest.json`, `CHECKLIST-TESTES.md` e `assets/` do Caderno) sem tocar nos arquivos oficiais do Trilha (`manifest.webmanifest`, `icons/`, `audio/`, `backgrounds/`).

## Como publicar no GitHub Pages
1. Extraia este ZIP em uma pasta limpa.
2. Abra o repositório **`EmersonBalbueno/trilha-da-informacao-ufpb`** (confira o nome no topo).
3. Clique em **Add file → Upload files** e arraste `index.html`, `pix-config.js`, `sw.js`, `manifest.webmanifest` e a pasta `icons/` para a raiz. *(As pastas opcionais `audio/` e `backgrounds/` que já existirem no repositório serão preservadas automaticamente.)*
4. Confirme o commit, aguarde 1 a 2 minutos e pressione **`Ctrl + F5`** em `https://emersonbalbueno.github.io/trilha-da-informacao-ufpb/`.

## Novidades da v5.9.11
- **Sobre Emerson Balbueno Teles:** nova janela acessível no **☰ Menu** e no rodapé, editável via `autor-config.js`.
- **Travas de integridade:** `data-app-id="trilha-da-informacao-ufpb"`, saneamento automático de estado local e workflow `.github/workflows/guardiao-integridade.yml` no GitHub Actions para barrar envios de arquivos estranhos.
- **Cor Original restaurada no seletor (`v5.9.11`):** agora o menu oferece **4 opções de layout** em grade 2×2 — **Original** (roxo real clássico), **Ametista** (lavanda suave), **Petróleo** (azul-ardósia suave) e **Acervo** (verde-sálvia suave).
- **Paleta Original suavizada (`v5.9.11`):** a cor **Original** (violeta-real) foi calibrada para um tom mais suave e confortável aos olhos (`#331F54`/`#563487` e fundo `#D6C5EE` com estampa em `0.76`), mantendo contraste WCAG AA/AAA.
- **Paletas atualizadas (`v5.9.11`):** **Original** substituída por **Lilás** (suave, padrão) e **Ametista** substituída por **Clássico** (bordô/vinho editorial suave), mantendo **Petróleo** e **Acervo**.
- **Autoria na faixa superior (`v5.9.11`):** exibida em destaque logo abaixo do título (`Autoria: Emerson Balbueno Teles`), clicável para abrir a janela **Sobre Emerson Balbueno Teles**.
