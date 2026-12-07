# Guia de Cores — Calma Grafite

Referência oficial da paleta **Calma Grafite**, derivada de `CalmaGrafite.colors` e do tema de ícones `CalmaGrafite-Icons`. Projetada para criar um ambiente **escuro, neutro, silencioso e confortável para longas sessões de foco** em qualquer aplicativo (editores de código, terminais, navegadores, Obsidian, GTK/Qt, apps web).

---

## 1. Princípios Visuais

- **Grafite frio e discreto:** superfícies escuras com leve inclinação fria, sem preto puro (`#000000`) nem branco puro (`#FFFFFF`), reduzindo fadiga visual.
- **Baixa saturação:** apenas um tom de destaque sóbrio (ardósia `#8796A8` / `#525E6C`) e cores semânticas dessaturadas (verde musgo, âmbar suave, vermelho terroso).
- **Hierarquia por luminosidade:** a profundidade entre painel, janela, conteúdo e botões é feita por degraus suaves de cinza grafite, sem bordas pesadas.

---

## 2. Paleta Completa

### Superfícies e Fundos (do mais profundo ao mais elevado)

| Token | HEX | RGB | Uso recomendado |
| :--- | :--- | :--- | :--- |
| **Fundo Base (View)** | `#191B1D` | `25, 27, 29` | Área principal de conteúdo, editor, listas, terminal |
| **Barra de Título Ativa (WM)** | `#1B1D1F` | `27, 29, 31` | Titlebar ativa, barra superior mais discreta |
| **Fundo de Janela / Tooltip** | `#202224` | `32, 34, 36` | Fundo geral da janela, sidebars, tooltips |
| **Fundo Alternado (Janela)** | `#232527` | `35, 37, 39` | Linhas alternadas em painéis, cabeçalho inativo alternado |
| **Fundo Alternado (View)** | `#242628` | `36, 38, 40` | Linhas zebradas, linha ativa do editor, cards sutis |
| **Cabeçalho / Barra Inativa** | `#252729` | `37, 39, 41` | Header, toolbar, titlebar inativa |
| **Cabeçalho Inativo** | `#282A2C` | `40, 42, 44` | Header quando a janela perde foco |
| **Superfície Elevada / Blend** | `#2B2D2F` | `43, 45, 47` | Menus pop-up, tooltip alternado, separadores suaves |
| **Botões / Controles** | `#303234` | `48, 50, 52` | Botões, campos de entrada, abas ativas, bordas sutis |
| **Estado Desabilitado** | `#38383A` | `56, 56, 58` | Elementos desabilitados, divisores visíveis |

---

### Textos e Hierarquia Tipográfica

| Token | HEX | RGB | Uso recomendado |
| :--- | :--- | :--- | :--- |
| **Texto sobre Seleção** | `#F5F5F5` | `245, 245, 245` | Texto principal sobre fundos de seleção (`#525E6C`) |
| **Título de Janela Ativa** | `#E1E1E1` | `225, 225, 225` | Título da janela ativa |
| **Texto Principal** | `#DEDEDE` | `222, 222, 222` | Texto padrão de interface, código e leitura |
| **Texto Ativo / Ênfase** | `#BEC6CF` | `190, 198, 207` | Itens ativos, texto levemente destacado |
| **Texto em Janela Inativa** | `#BEC0C2` | `190, 192, 194` | Texto de cabeçalho em janelas sem foco |
| **Links** | `#A5B2C2` | `165, 178, 194` | Hiperlinks, referências clicáveis |
| **Links Visitados** | `#A0A5AB` | `160, 165, 171` | Links já visitados |
| **Título de Janela Inativa** | `#96999D` | `150, 153, 157` | Título em janela sem foco |
| **Texto Secundário / Inativo** | `#91969B` | `145, 150, 155` | Comentários, placeholders, metadados, rótulos secundários |
| **Texto Secundário Inativo** | `#82878C` | `130, 135, 140` | Rótulos desativados ou em segundo plano |

---

### Destaque, Seleção e Interação

| Token | HEX | RGB | Uso recomendado |
| :--- | :--- | :--- | :--- |
| **Seleção (Fundo Normal)** | `#525E6C` | `82, 94, 108` | Item selecionado em listas, texto selecionado, destaque contido (usar texto `#F5F5F5`) |
| **Seleção (Fundo Alternado)** | `#4B535E` | `75, 83, 94` | Seleção em linhas alternadas ou sem foco |
| **Destaque / Foco (Accent)** | `#8796A8` | `135, 150, 168` | Borda de foco, indicador de aba ativa, sliders, switches, botões primários* |
| **Hover (Realce)** | `#A4AFBC` | `164, 175, 188` | Estado *hover* de foco, botões primários ao passar o mouse |

> **Regra de contraste no Accent:** quando `#8796A8` for usado como **fundo sólido** (ex.: botão primário ou badge), prefira texto escuro `#191B1D` (contraste `5.72:1`) em vez de branco (`2.77:1`). Sobre `#525E6C`, use texto claro `#F5F5F5`.

---

### Cores Semânticas (Status e Feedback)

| Estado | Sobre fundo escuro | Sobre seleção (`#525E6C`) | Janela inativa | Uso |
| :--- | :--- | :--- | :--- | :--- |
| **Positivo / Sucesso** | `#7DA98B` (`125,169,139`) | `#C8E6D2` (`200,230,210`) | `#739B82` | Sucesso, diff adicionado, status online |
| **Neutro / Aviso** | `#C29F69` (`194,159,105`) | `#F0DCB9` (`240,220,185`) | `#B49669` | Avisos, modificações, atenção |
| **Negativo / Erro** | `#CD7575` (`205,117,117`) | `#F5BEBE` (`245,190,190`) | `#BE7070` | Erros, remoção, alertas críticos |

---

### Ícones e Pastas (`CalmaGrafite-Icons`)

| Elemento | HEX | Opacidade | Uso |
| :--- | :--- | :--- | :--- |
| **Corpo das Pastas** | `#A8ACB0` | `100%` | Pastas em grade (`32px` a `96px`) — cinza grafite neutro de baixo brilho |
| **Emblemas Internos** | `#252729` | `80%` | Símbolos gravados no centro das pastas (Documentos, Músicas, etc.) |
| **Ícones Lineares (Sidebar)** | `#DEDEDE` | `100%` | Ícones simbólicos de `16px`, `22px` e `24px` (seguem a cor do texto) |

---

## 3. Paleta ANSI para Terminais (Konsole, Kitty, Alacritty, Ghostty)

Harmonizada sobre `#191B1D` com texto `#DEDEDE` e cursor `#8796A8`:

| Cor ANSI | Normal | Brilhante (Bright) |
| :--- | :--- | :--- |
| **Preto (0 / 8)** | `#252729` | `#52565B` |
| **Vermelho (1 / 9)** | `#CD7575` | `#DC8E8E` |
| **Verde (2 / 10)** | `#7DA98B` | `#95BF9F` |
| **Amarelo (3 / 11)** | `#C29F69` | `#D4B483` |
| **Azul (4 / 12)** | `#8796A8` | `#A4AFBC` |
| **Magenta (5 / 13)** | `#A88FA8` | `#BDA6BD` |
| **Ciano (6 / 14)** | `#7EA4A8` | `#97BABE` |
| **Branco (7 / 15)** | `#C5C9CC` | `#DEDEDE` |

- **Background:** `#191B1D`
- **Foreground:** `#DEDEDE`
- **Selection Background:** `#525E6C`
- **Selection Foreground:** `#F5F5F5`
- **Cursor:** `#8796A8` (texto sob cursor: `#191B1D`)

---

## 4. Snippets Prontos para Outros Apps

### CSS (Obsidian, Vivaldi, Firefox `userChrome.css`, Discord, Web)

```css
:root {
  /* Superfícies */
  --cg-bg-base: #191B1D;
  --cg-bg-window: #202224;
  --cg-bg-alt: #242628;
  --cg-bg-header: #252729;
  --cg-bg-elevated: #2B2D2F;
  --cg-bg-control: #303234;
  --cg-border: #38383A;

  /* Textos */
  --cg-text-primary: #DEDEDE;
  --cg-text-strong: #F5F5F5;
  --cg-text-active: #BEC6CF;
  --cg-text-muted: #91969B;
  --cg-text-subtle: #82878C;
  --cg-link: #A5B2C2;
  --cg-link-visited: #A0A5AB;

  /* Destaque e Seleção */
  --cg-accent: #8796A8;
  --cg-accent-hover: #A4AFBC;
  --cg-accent-fg: #191B1D;
  --cg-selection-bg: #525E6C;
  --cg-selection-alt: #4B535E;
  --cg-selection-fg: #F5F5F5;

  /* Semânticas */
  --cg-positive: #7DA98B;
  --cg-neutral: #C29F69;
  --cg-negative: #CD7575;

  /* Pastas / Ícones */
  --cg-folder: #A8ACB0;
  --cg-folder-emblem: rgba(37, 39, 41, 0.8);
}
```

### JSON (Editores, VS Code, Zed, Scripts)

```json
{
  "name": "Calma Grafite",
  "surfaces": {
    "base": "#191B1D",
    "titlebarActive": "#1B1D1F",
    "window": "#202224",
    "windowAlt": "#232527",
    "viewAlt": "#242628",
    "header": "#252729",
    "headerInactive": "#282A2C",
    "elevated": "#2B2D2F",
    "control": "#303234",
    "disabled": "#38383A"
  },
  "text": {
    "onSelection": "#F5F5F5",
    "title": "#E1E1E1",
    "primary": "#DEDEDE",
    "active": "#BEC6CF",
    "link": "#A5B2C2",
    "visited": "#A0A5AB",
    "muted": "#91969B",
    "subtle": "#82878C",
    "onAccent": "#191B1D"
  },
  "accent": {
    "focus": "#8796A8",
    "hover": "#A4AFBC",
    "selection": "#525E6C",
    "selectionAlt": "#4B535E"
  },
  "semantic": {
    "positive": "#7DA98B",
    "neutral": "#C29F69",
    "negative": "#CD7575"
  },
  "icons": {
    "folder": "#A8ACB0",
    "folderEmblem": "#252729",
    "symbolic": "#DEDEDE"
  }
}
```

---

## 5. Checklist Rápido ao Tematizar um Novo App

1. **Fundo principal do conteúdo:** `#191B1D`
2. **Barra lateral / painéis:** `#202224` (ou `#252729` para cabeçalhos)
3. **Botões e inputs:** `#303234` com borda sutil `#38383A` (ou sem borda, apenas mudança de tom)
4. **Texto principal / secundário:** `#DEDEDE` / `#91969B`
5. **Item selecionado em listas:** fundo `#525E6C` + texto `#F5F5F5`
6. **Foco, cursor, aba ativa e destaque:** `#8796A8` (hover `#A4AFBC`)
7. **Sucesso / Aviso / Erro:** `#7DA98B` / `#C29F69` / `#CD7575`
